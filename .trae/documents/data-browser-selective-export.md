# 数据浏览页改造 + 按条目选择性导出

## Context

用户需求：参考外部采集工具的 UI 重做"数据浏览"页 —— 列表展示 sqlite 中已采集的知乎内容（回答/想法/文章），支持勾选、筛选、搜索，并按条目选择性导出为电子书。关键规则（已与用户确认）：

- **同一数据可能需要导出多种格式**（如先前导出过 PDF，现在还想要 HTML）
- 导出状态按 **(条目, 格式)** 记录：目标格式未导出过 → 直接导出；所选条目在目标格式上已有记录 → 弹确认"重新导出"
- 勾选条目**合并为一本电子书**（每条一个章节），书名默认 `知乎数据导出_YYYY-MM-DD_HHmm`（弹窗可改）

现状：[db_explorer/index.tsx](file:///e:/Dsektop/项目资源/zhihuhelp/client/src/page/home/component/db_explorer/index.tsx) 只有汇总统计卡片；导出只能走 `Generate:Customer` 按任务全量导出。

## 方案总览（导出链路）

```
前端勾选 → electronAPI['export-db-records']({recordList, formats, bookname, force?})
→ 主进程 handler（复用 index.ts 的 isRunning 锁）→ MExportRecord.asyncEnsureTable()（老库兜底建表）
→ 查 Export_Record 计算冲突：有同格式已导出且未带 force → 返回 {needConfirm, conflictList} 前端弹确认
→ new GenerateSelected().initTask(param) + cmd.run()（直接实例化注入，不走 CommandRegistry——registry.handle 不支持传参）
→ 模型按 ID 批量取 Record（MAnswer.asyncGetAnswerList / MPin.asyncGetPinList / MArticle.asyncGetArticleList）
→ new Page_Question/Page_Pin/Page_Article + page.add({actionAt:0, record}) → Unit_混合类型({pageList}) → Ebook_Column({bookname, unitList:[mix]})（不分卷）
→ 继承调用父类 generateEpub / generateMarkdown / generatePdf（已核实均为 public，customer.ts 零改动）
→ 成功后逐条写 Export_Record → finally 清理 htmlCachePath/epubCachePath + CommonUtil.asyncCleanImgCache()
→ 进度经 Base.log → logger 文件 → 运行日志页轮询自动可见
```

## 实施步骤

### 后端（src/）

**1. [init.sql](file:///e:/Dsektop/项目资源/zhihuhelp/src/command/init.sql)** 末尾追加建表（Init:Env 按 `;` 分割逐条 `knex.raw` 执行，天然幂等）：

```sql
CREATE TABLE IF NOT EXISTS `Export_Record` (
  `record_type` varchar(20) NOT NULL, --- answer/pin/article
  `record_id` varchar(100) NOT NULL,
  `format` varchar(20) NOT NULL,       --- epub/html/markdown/pdf
  `exported_at` int(11) NOT NULL,
  PRIMARY KEY (`record_type`, `record_id`, `format`)
);
```

**2. 新建 `src/model/export_record.ts`**（参照 `src/model/pin.ts` 风格）：
- `static asyncEnsureTable()`：内联上述 CREATE TABLE IF NOT EXISTS（老用户库升级兜底，导出前调用）
- `static asyncGetExportedMap(recordIdList, recordType?)`：whereIn 查询，返回 `Map<"${type}_${id}_${format}", exportedAt>`
- `static asyncReplaceExportRecord(item)`：replaceInto 写入

**3. 新建 `src/command/generate/selected.ts`** — `class GenerateSelected extends GenerateCustomer`：
- `initTask(param)` 注入 `{recordList: {recordType, recordId}[], formats, bookname, imageQuilty, watermark}`
- 重写 `execute()`：按类型分组 → 模型批量取数（解析失败条目 log 跳过）→ 构造 pageList（复用模式见 customer.ts L372-378：`new Package.Page_Pin(); page.add({actionAt: 0, record: item})`；Page_Question 需 `baseInfo: item.question`，见 L356-362；Page_Article 同理）→ `new Package.Unit_混合类型({pageList})` → 单一 `Ebook_Column`（**不调用 autoSplitUnitPackage**，一本书不分卷）→ 按 formats 调父类 `generateEpub/generateMarkdown/generatePdf` → 逐条写 Export_Record
- finally 复制 customer.ts L140-151 的清理逻辑（htmlCachePath/epubCachePath + asyncCleanImgCache）
- **不触碰 PathConfig.configUri**，避免干扰任务配置文件

**4. [src/index.ts](file:///e:/Dsektop/项目资源/zhihuhelp/src/index.ts)**（app.whenReady 回调内，与 L280 start-customer-task 同作用域以共享 `isRunning` 锁）新增两个 handler：

- `get-db-record-list`：入参 `{pageNo, pageSize, recordType: 'all'|'answer'|'pin'|'article', keyword}`
  - 单类型直查对应表；all 用 UNION ALL 子查询（三表 SELECT 列别名统一：主键、类型标记、raw_json、时间列）+ LIMIT/OFFSET，count 用同子查询 COUNT
  - 主进程 JSON.parse raw_json 提取展示字段，逐条 try/catch（失败显示 id 占位）：`{recordType, recordId, title, authorName, sourceTitle, voteupCount, commentCount, imgCount, createdAt}`
  - sourceTitle：answer→`question.title`；article→column 信息（raw_json 缺失时 `-`）；pin→固定"想法"
  - imgCount：`(String(content).match(/<img/g)||[]).length`
  - **字段名注意**：Pin 赞同数字段是 `like_count`，Answer 是 `voteup_count`（见 package.ts L294 与 answer.d.ts）
  - keyword 过滤在主进程内存做（单用户库千级数据，可接受）
  - 导出状态：对本页 recordIdList 二次查询 `asyncGetExportedMap` 组装 `exportedList: [{format, exportedAt}]`
- `export-db-records`：入参 `{recordList, formats, bookname?, force?}`
  - isRunning 检查/置位 → `asyncEnsureTable()` → 计算冲突（条目×格式交集）：有冲突且未带 force → 返回 `{status:'needConfirm', conflictList}`；带 force 继续
  - 读 `CommonUtil.getConfig()` 取 imageQuilty 与 comment 水印 → 实例化 GenerateSelected 注入并 `await cmd.run()` → `shell.showItemInFolder(PathConfig.outputPath)`
  - 返回 `{status:'success'|'failed'|'busy', message?}`

**5. [src/preload.js](file:///e:/Dsektop/项目资源/zhihuhelp/src/preload.js)**：按现有模式各加一行 `['get-db-record-list']`、`['export-db-records']`（前端直接按现有 `window.electronAPI['xxx']()` 括号访问风格使用，项目无 electronAPI 全局类型声明，无需新增 d.ts）。

### 前端（client/src/page/home/component/db_explorer/）

**6. 页面改造**（[index.tsx](file:///e:/Dsektop/项目资源/zhihuhelp/client/src/page/home/component/db_explorer/index.tsx)）：
- 顶部保留一行精简统计（沿用 `get-db-summary-info`：文章/回答/想法 数量），移除"汇总类别"Card.Grid 区块
- 新建子组件：
  - `component/Toolbar.tsx`：类型筛选 Radio.Group（全部/回答/想法/文章）+ Input.Search（标题/作者）+ 格式多选 Select（选项复用 `client/src/resource/const/task_config.ts` 的 Const_Export_Format_*）+ "导出选中 (N)" + "导出全部" + "刷新"
  - `component/RecordTable.tsx`：antd Table 服务端分页，`rowKey="${recordType}_${recordId}"`，rowSelection 勾选；列：标题（副行小字 id）/作者/来源/赞同/评论/图片数/时间/导出状态（Tag：灰"未导出"、蓝"PDF 2026-09-20"等）
  - `component/ExportModal.tsx`：书名 Input（默认 `知乎数据导出_${dayjs().format('YYYY-MM-DD_HHmm')}`）+ 格式回显；needConfirm 时展示"N 条已在所选格式导出过，将重新生成"→ 确认后带 `force: true` 重新 invoke；导出后提示可到运行日志页查看进度
- `state/index.ts` / `resource/type/index.d.ts` / `resource/const/index.ts`：扩展 listQuery（pageNo/pageSize/recordType/keyword）、recordList、total、selectedRowKeys、exportFormats、exportModalOpen、exporting 状态与类型

## IPC 契约

| 通道 | 入参 | 返回 |
|---|---|---|
| `get-db-record-list` | `{pageNo,pageSize,recordType,keyword}` | `{total, recordList}`，每项含 exportedList |
| `export-db-records` | `{recordList,formats,bookname?,force?}` | `{status:'success'\|'failed'\|'busy'\|'needConfirm', message?, conflictList?}` |

## 风险与注意点

- raw_json 解析失败：列表逐条 try/catch 占位显示；导出时跳过并 log
- 选择性导出不自动分卷（跳过 autoSplitUnitPackage）；pageList 按创建时间倒序排一次
- 导出为长任务（需下载图片）：isRunning 锁期间拒绝其它任务（'busy'）；确认弹窗后前端提示去运行日志页看进度
- sqlite UNION ALL 分页需子查询包裹，三表 SELECT 别名必须一致

## 验证

1. `npm run build` 编译主进程；终端 A `npm run startgui`；终端 B `npm run start`
2. 数据浏览页：分页/类型筛选/关键词搜索/图片数/导出状态 Tag 显示正确
3. 勾选 2-3 条混合条目 → 导出 EPUB+HTML → 到 `知乎助手输出的电子书/` 验证产物（一本书、每条一章节）
4. 同条目同格式再导出 → 验证"重新导出"确认弹窗；先前只导 PDF 再选 HTML → 验证直接导出不弹确认
5. 导出期间到采集任务页验证任务锁提示；运行日志页确认日志滚动
6. `cd client && npm run build` 验证前端编译通过

import * as Const_TaskConfig from '../../../constant/task_config'
import TypeTaskConfig from '../../../type/task_config'
import * as Package from '../resource/library/package'
import { generateColumnTitle } from './book_title'
import { Type_Command_Logger } from './ebook_types'
import UnitCollector from './unit_collector'

/**
 * 单元构建与排序分卷: 汇总各任务单元, 按生成方式与排序规则处理后, 按分卷上限拆分为电子书列表
 */
class BookBuilder {
  private unitCollector: UnitCollector

  constructor(private command: Type_Command_Logger) {
    this.unitCollector = new UnitCollector(command)
  }

  /**
   * 根据生成配置, 生成电子书资源包
   * @param generateConfig
   */
  async asyncGetColumnPackage({
    fetchTaskList,
    generateConfig,
  }: {
    fetchTaskList: TypeTaskConfig.Type_Task_Config['fetchTaskList']
    generateConfig: TypeTaskConfig.Type_Task_Config['generateConfig']
  }) {
    // 生成类型
    let generateType = generateConfig.generateType
    let bookname = generateConfig.bookTitle

    // 需要逆序后, 排序出来才是实际要求的结果
    let reversedOrderByList = [...generateConfig.orderByList].reverse()

    // 根据生成类型, 制定最终结果数据集

    // 最终电子书数据列表
    let unitPackageList: Package.Type_Unit_Item[] = []
    // 与 unitPackageList 一一对应的自定义书名(独立输出时优先使用, 为空则按任务自动生成)
    let unitCustomTitleList: string[] = []
    let mixUnitPackage = new Package.Unit_混合类型({
      pageList: [],
    })
    for (let fetchTask of fetchTaskList) {
      let unitPackage = await this.unitCollector.asyncGetUnitPackageByFetchTask(fetchTask)
      if (unitPackage === undefined) {
        // 未查找到元素则直接跳过
        continue
      }

      // 混合类型需要单独处理
      if (unitPackage.type === Const_TaskConfig.Const_Task_Type_混合类型) {
        // 所有混合类型合并为一本电子书
        for (let page of unitPackage.pageList) {
          mixUnitPackage.add(page)
        }
      } else {
        unitPackageList.push(unitPackage)
        unitCustomTitleList.push((fetchTask.bookTitle ?? '').trim())
      }
    }
    // 如果有混合类型任务, 合并后作为最后一项加在最后
    if (mixUnitPackage.pageList.length > 0) {
      unitPackageList.push(mixUnitPackage)
      // 混合类型由多个任务合并而成, 不使用单一任务的自定义书名
      unitCustomTitleList.push('')
    }

    // 日期范围筛选
    const dateRange = generateConfig.dateRange
    if (dateRange && (dateRange.startDate || dateRange.endDate)) {
      this.command.log(`应用日期范围筛选: ${dateRange.startDate || '无限制'} 至 ${dateRange.endDate || '无限制'}`)
      const startTimestamp = dateRange.startDate ? new Date(dateRange.startDate).getTime() : 0
      const endTimestamp = dateRange.endDate ? new Date(dateRange.endDate).getTime() + 86400000 : Infinity // 结束日期包含当天

      for (let unitPackage of unitPackageList) {
        unitPackage.pageList = unitPackage.pageList.filter((page) => {
          // 获取页面的创建时间（使用第一个记录的创建时间）
          // answer 使用 created_time, article 和 pin 使用 created
          const record = page.recordList[0]?.record as any
          const pageTime = (record?.created_time ?? record?.created ?? 0) as number
          return pageTime >= startTimestamp && pageTime <= endTimestamp
        })
      }
      // 过滤掉没有页面的单元包(自定义书名列表同步过滤, 保持与单元包一一对应)
      let filteredUnitPackageList: Package.Type_Unit_Item[] = []
      let filteredUnitCustomTitleList: string[] = []
      for (let [index, unitPackage] of unitPackageList.entries()) {
        if (unitPackage.pageList.length > 0) {
          filteredUnitPackageList.push(unitPackage)
          filteredUnitCustomTitleList.push(unitCustomTitleList[index] ?? '')
        }
      }
      unitPackageList = filteredUnitPackageList
      unitCustomTitleList = filteredUnitCustomTitleList
      this.command.log(`日期筛选完成，剩余 ${unitPackageList.length} 个单元包`)
    }

    // 对数据进行排序
    // 首先对数据进行预处理
    switch (generateType) {
      case Const_TaskConfig.Const_Generate_Type_独立输出电子书:
        // 单独输出不需要额外处理
        break
      case Const_TaskConfig.Const_Generate_Type_合并输出电子书_按任务拆分章节:
        //按任务合并章节不需要额外处理
        break
      case Const_TaskConfig.Const_Generate_Type_合并输出电子书_内容打乱重排:
        {
          // 打乱重排的话需要先将数据进行合并

          // 先将所有数据混合起来
          let mixUnitPackage = new Package.Unit_混合类型({
            pageList: [],
          })
          for (let unitPackage of unitPackageList) {
            for (let page of unitPackage.pageList) {
              mixUnitPackage.add(page)
            }
          }
          unitPackageList = [mixUnitPackage]
        }
        break
    }
    // 然后排序
    for (let unitPackage of unitPackageList) {
      for (let orderConfig of reversedOrderByList) {
        // 直接调用每个单元中的sort方法即可
        unitPackage.sortPageList({
          orderBy: orderConfig.orderBy,
          orderWith: orderConfig.orderWith,
        })
      }
    }

    // 对数据进行分卷
    let epubRecordList: Package.Ebook_Column[] = []
    switch (generateType) {
      case Const_TaskConfig.Const_Generate_Type_独立输出电子书:
        for (let [index, unitPackage] of unitPackageList.entries()) {
          // 每个单元输出为一本电子书, 优先使用任务配置的自定义书名, 为空则按任务自动生成
          let customTitle = unitCustomTitleList[index] ?? ''
          let subEpubRecordList = this.autoSplitUnitPackage({
            unitItemList: [unitPackage],
            booktitle: customTitle || generateColumnTitle(unitPackage),
            generateConfig,
          })
          for (let item of subEpubRecordList) {
            epubRecordList.push(item)
          }
        }
        break
      case Const_TaskConfig.Const_Generate_Type_合并输出电子书_内容打乱重排:
      case Const_TaskConfig.Const_Generate_Type_合并输出电子书_按任务拆分章节:
        {
          // 所有单元合并输出为一本电子书
          let subEpubRecordList = this.autoSplitUnitPackage({
            unitItemList: unitPackageList,
            booktitle: bookname,
            generateConfig,
          })
          epubRecordList = [...epubRecordList, ...subEpubRecordList]
        }
        break
    }
    return epubRecordList
  }

  /**
   * 自动将单元列表拆分后返回epub卷列表
   */
  autoSplitUnitPackage({
    unitItemList,
    booktitle,
    generateConfig,
  }: {
    unitItemList: Package.Type_Unit_Item[]
    /**
     * 基础标题名
     */
    booktitle: string
    generateConfig: TypeTaskConfig.Type_Task_Config['generateConfig']
  }): Package.Ebook_Column[] {
    let totalItemCount = 0
    for (let unitItem of unitItemList) {
      totalItemCount = totalItemCount + unitItem.getItemCount()
    }

    let totalColumnCount = Math.ceil(totalItemCount / generateConfig.maxItemInBook)
    if (totalColumnCount <= 1) {
      // 不需要分卷
      return [
        new Package.Ebook_Column({
          bookname: booktitle,
          unitList: [...unitItemList],
        }),
      ]
    }

    // 解除引用
    let processUnitList = [...unitItemList]
    let epubItemList: Package.Ebook_Column[] = []
    for (let currentBookColumnIndex = 1; processUnitList.length > 0; currentBookColumnIndex++) {
      // 总卷数确定, 从前往后加即可
      // 注意: 分卷名不能包含"/", 否则在Windows上会被当成路径分隔符, 导致epub/pdf/html输出路径错乱(ENOENT)
      let bookname = `${booktitle}_${currentBookColumnIndex}-${totalColumnCount}卷`

      let currentUnitList: Package.Type_Unit_Item[] = []
      let currentItemCount = 0
      // 取出第一个unit
      let nextUnit = processUnitList.shift() as Package.Type_Unit_Item
      if (nextUnit === undefined) {
        continue
      }

      while (currentItemCount + nextUnit.getItemCount() < generateConfig.maxItemInBook) {
        currentUnitList.push(nextUnit)
        // 累加当前卷已容纳的条目数, 否则判断永远基于0, 会把所有小单元全部塞进同一卷,
        // 导致实际卷数少于总卷数(totalColumnCount), 出现"1-4卷/2-4卷/3-4卷但无4-4卷"的问题
        currentItemCount += nextUnit.getItemCount()
        nextUnit = processUnitList.shift() as Package.Type_Unit_Item
        if (nextUnit === undefined) {
          break
        }
      }
      // 判断nextUnit的情况
      // 若nextUnit为undefined, 说明所有数据均已取出, 可以正常构建epub代码
      // 若不为undefined, 说明currentPageCount + nextUnit的值超过了阈值, 需要对nextUnit进行拆分
      if (nextUnit === undefined) {
        let epubItem = new Package.Ebook_Column({
          bookname: bookname,
          unitList: currentUnitList,
        })
        epubItemList.push(epubItem)
      } else {
        // 对unit进行拆分
        let legalUnit: Package.Type_Unit_Item
        let remainUnit: Package.Type_Unit_Item

        switch (nextUnit.type) {
          case Const_TaskConfig.Const_Task_Type_专栏:
            legalUnit = new Package.Unit_专栏({
              info: nextUnit.info,
              pageList: [],
            })
            remainUnit = new Package.Unit_专栏({
              info: nextUnit.info,
              pageList: [],
            })
            break
          case Const_TaskConfig.Const_Task_Type_收藏夹:
            legalUnit = new Package.Unit_收藏夹({
              info: nextUnit.info,
              pageList: [],
            })
            remainUnit = new Package.Unit_收藏夹({
              info: nextUnit.info,
              pageList: [],
            })
            break
          case Const_TaskConfig.Const_Task_Type_话题:
            legalUnit = new Package.Unit_话题({
              info: nextUnit.info,
              pageList: [],
            })
            remainUnit = new Package.Unit_话题({
              info: nextUnit.info,
              pageList: [],
            })
            break
          case Const_TaskConfig.Const_Task_Type_混合类型:
            legalUnit = new Package.Unit_混合类型({
              pageList: [],
            })
            remainUnit = new Package.Unit_混合类型({
              pageList: [],
            })
            break
          default: {
            legalUnit = new Package.Unit_用户({
              info: nextUnit.info,
              pageList: [],
              type: nextUnit.type,
            })
            remainUnit = new Package.Unit_用户({
              info: nextUnit.info,
              pageList: [],
              type: nextUnit.type,
            })
          }
        }

        // 生成当前单元和剩余单元对应的页码
        let legalItemCount = generateConfig.maxItemInBook - currentItemCount
        let legalPageList: typeof nextUnit.pageList = []
        let remainPageList: typeof nextUnit.pageList = []
        for (let page of nextUnit.pageList) {
          if (legalItemCount >= page.getItemCount()) {
            legalPageList.push(page)
            legalItemCount = legalItemCount - page.getItemCount()
            continue
          }
          if (legalItemCount < page.getItemCount()) {
            if (legalItemCount > 0) {
              // 从page中取出还可以被放置的部分
              let legalPage = page.slice(0, legalItemCount)
              legalPageList.push(legalPage)
              let remainPage = page.slice(legalItemCount)
              remainPageList.push(remainPage)
              // 剩余元素数一定为0
              legalItemCount = 0
            } else {
              remainPageList.push(page)
            }
            continue
          }
        }

        for (let page of legalPageList) {
          legalUnit.add(page)
        }
        currentUnitList.push(legalUnit)
        let epubItem = new Package.Ebook_Column({
          bookname: bookname,
          unitList: currentUnitList,
        })
        epubItemList.push(epubItem)

        // 溢出部分重新放回待处理列表(恰好整除时剩余为空, 不再回塞, 避免产生空卷)
        if (remainPageList.length > 0) {
          for (let page of remainPageList) {
            remainUnit.add(page)
          }
          processUnitList.unshift(remainUnit)
        }
      }
    }

    return epubItemList
  }
}

export default BookBuilder

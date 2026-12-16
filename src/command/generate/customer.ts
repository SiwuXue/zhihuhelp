import Base from '../../command/base'
import TaskControl from '../../library/task_control'
import * as Const_TaskConfig from '../../constant/task_config'
import { Type_Task_Config } from '../../type/task_config'
import PathConfig from '../../config/path'
import CommonUtil from '../../library/util/common'
import fs from 'fs'
import json5 from 'json5'
import shelljs from 'shelljs'

import BookBuilder from './library/book_builder'
import EbookExporter from './library/ebook_exporter'

class GenerateCustomer extends Base {
  public static commandName = 'Generate:Customer'
  public static description = `输出自定义电子书`

  async execute(): Promise<any> {
    try {
      this.log(`从${PathConfig.configUri}中读取配置文件`)
      let fetchConfigJSON = fs.readFileSync(PathConfig.configUri).toString()
      let customerTaskConfig: Type_Task_Config = json5.parse(fetchConfigJSON)

      let generateConfig = customerTaskConfig.generateConfig
      let fetchTaskList = customerTaskConfig.fetchTaskList
      let imageQuilty = generateConfig.imageQuilty

      // 收集数据并构建电子书资源包
      let bookBuilder = new BookBuilder(this)
      let epubColumnList = await bookBuilder.asyncGetColumnPackage({ fetchTaskList, generateConfig })

      // 按配置输出各格式电子书
      let exporter = new EbookExporter(this)
      for (let epubColumn of epubColumnList) {
        // 暂停检查点: 每本书生成前挂起等待, 恢复后继续生成(断点续传)
        await TaskControl.asyncWaitIfPaused()
        let bookname = epubColumn.bookname
        let exportFormat = generateConfig.exportFormat || Const_TaskConfig.Const_Default_Export_Format_List
        this.log(`输出电子书:${bookname}, 格式:${exportFormat.join(',')}`)

        let needGenerateEpub = exportFormat.includes(Const_TaskConfig.Const_Export_Format_EPUB)
        let needGenerateHtml = exportFormat.includes(Const_TaskConfig.Const_Export_Format_HTML)
        let watermark = generateConfig.comment || ''

        // 生成 EPUB / HTML（二者共用同一套 HTML 内容生成流程）
        if (needGenerateEpub || needGenerateHtml) {
          await exporter.generateEpub({
            epubColumn,
            imageQuilty,
            needGenerateEpub,
            needGenerateHtml,
            watermark,
          })
        }

        // 生成 Markdown
        if (exportFormat.includes(Const_TaskConfig.Const_Export_Format_Markdown)) {
          await exporter.generateMarkdown({
            epubColumn,
            imageQuilty,
            watermark,
          })
        }

        // 生成 PDF
        if (exportFormat.includes(Const_TaskConfig.Const_Export_Format_PDF)) {
          await exporter.generatePdf({
            epubColumn,
            imageQuilty,
            watermark,
          })
        }

        this.log(`电子书:${bookname}输出完毕`)
      }
      this.log(`所有电子书输出完毕`)
    } finally {
      // 无论生成成功还是中途异常, 都执行清理, 防止临时/图片缓存长期占用磁盘
      this.log(`开始清理中间缓存目录`)
      // htmlCachePath: EPUB 和 PDF 生成过程中的 HTML/图片临时目录
      shelljs.rm('-rf', PathConfig.htmlCachePath)
      // epubCachePath: EPUB 生成过程中的临时打包目录
      shelljs.rm('-rf', PathConfig.epubCachePath)
      this.log(`中间缓存目录清理完毕`)
      // 按容量上限清理全局图片缓存(imgPool), 防止只进不出占满磁盘
      CommonUtil.asyncCleanImgCache()
    }
    // 全部完成后打开文件夹
  }

  /**
   * 供子类(如数据浏览页勾选导出)复用的格式生成方法
   */
  async generateEpub(params: Parameters<EbookExporter['generateEpub']>[0]) {
    return new EbookExporter(this).generateEpub(params)
  }

  async generateMarkdown(params: Parameters<EbookExporter['generateMarkdown']>[0]) {
    return new EbookExporter(this).generateMarkdown(params)
  }

  async generatePdf(params: Parameters<EbookExporter['generatePdf']>[0]) {
    return new EbookExporter(this).generatePdf(params)
  }
}

export default GenerateCustomer

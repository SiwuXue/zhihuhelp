import path from 'path'
import dayjs from 'dayjs'
import { ReactElement } from 'react'
import * as Consts from '../resource/const/index'
import * as Const_TaskConfig from '../../../constant/task_config'
import TypeTaskConfig from '../../../type/task_config'
import PathConfig from '../../../config/path'
import CommonUtil from '../../../library/util/common'
import * as Date_Format from '../../../constant/date_format'
import * as Package from '../resource/library/package'
import HtmlRender from './html_render'
import EpubGenerator from './epub_generator'
import MarkdownGenerator from './markdown_generator'
import PdfGenerator from './pdf_generator'
import { Type_Command_Logger, Type_Generate_Html, Type_Index_Record } from './ebook_types'
import { generateColumnTitle } from './book_title'

/**
 * 电子书各格式导出: 页面渲染(单元信息页/内容页/目录)与 EPUB/HTML/Markdown/PDF 输出
 */
class EbookExporter {
  constructor(private command: Type_Command_Logger) {}

  /**
   * 将unit转换成信息页
   * @param unit
   */
  generateUnitInfoHtml(unit: Package.Type_Unit_Item): Type_Generate_Html {
    let pageTitle = generateColumnTitle(unit)
    let filename = ""
    // 渲染结果
    let renderResult
    switch (unit.type) {
      case Const_TaskConfig.Const_Task_Type_混合类型:
        renderResult = HtmlRender.renderInfoPage({
          title: `混合类型_${dayjs().format(Date_Format.Const_Display_By_Second)}`,
        })
        filename = `mix_type_${dayjs().format(Date_Format.Const_Display_By_Second)}`
        break
      case Const_TaskConfig.Const_Task_Type_收藏夹:
        renderResult = HtmlRender.renderInfoPage({
          title: `收藏夹_${unit.info['title']}(${unit.info['id']})`,
        })
        filename = `collection_type_${unit.info['id']}`
        break
      case Const_TaskConfig.Const_Task_Type_专栏:
        renderResult = HtmlRender.renderInfoPage({
          title: `专栏_${unit.info['title']}(${unit.info['id']})`,
        })
        filename = `column_type_${unit.info['id']}`
        break
      case Const_TaskConfig.Const_Task_Type_话题:
        renderResult = HtmlRender.renderInfoPage({
          title: `话题_${unit.info['name']}(${unit.info['id']})`,
        })
        filename = `topic_type_${unit.info['id']}`
        break
      case Const_TaskConfig.Const_Task_Type_用户提问过的所有问题:
      case Const_TaskConfig.Const_Task_Type_用户的所有回答:
      case Const_TaskConfig.Const_Task_Type_用户发布的所有文章:
      case Const_TaskConfig.Const_Task_Type_销号用户的所有回答:
      case Const_TaskConfig.Const_Task_Type_用户发布的所有想法:
      case Const_TaskConfig.Const_Task_Type_用户赞同过的所有回答:
      case Const_TaskConfig.Const_Task_Type_用户赞同过的所有文章:
      case Const_TaskConfig.Const_Task_Type_用户关注过的所有问题:
        {
          let userName = `用户_${unit.info['name']}(${unit.info['id']})`
          switch (unit.type) {
            case Const_TaskConfig.Const_Task_Type_用户提问过的所有问题:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}_提问过的所有问题`,
              })
              filename = `author_type_${unit.info['id']}_ask_all_question`
              break
            case Const_TaskConfig.Const_Task_Type_用户的所有回答:
            case Const_TaskConfig.Const_Task_Type_销号用户的所有回答:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}_的所有回答`,
              })
              filename = `author_type_${unit.info['id']}_all_answer`
              break
            case Const_TaskConfig.Const_Task_Type_用户发布的所有文章:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}_发布的所有文章`,
              })
              filename = `author_type_${unit.info['id']}_all_article`
              break
            case Const_TaskConfig.Const_Task_Type_用户发布的所有想法:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}_发布的所有想法`,
              })
              filename = `author_type_${unit.info['id']}_all_pin`
              break
            case Const_TaskConfig.Const_Task_Type_用户赞同过的所有回答:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}_赞同过的所有回答`,
              })
              filename = `author_type_${unit.info['id']}_all_argee_answer`
              break
            case Const_TaskConfig.Const_Task_Type_用户赞同过的所有文章:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}_赞同过的所有文章`,
              })
              filename = `author_type_${unit.info['id']}_all_argee_article`
              break
            case Const_TaskConfig.Const_Task_Type_用户关注过的所有问题:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}_关注过的所有问题`,
              })
              filename = `author_type_${unit.info['id']}_all_follow_question`
              break
            default:
              renderResult = HtmlRender.renderInfoPage({
                title: `${userName}`,
              })
              filename = `author_type_default_${dayjs().format(Date_Format.Const_Display_By_Second)}`
          }
        }
        break
      default:
        renderResult = HtmlRender.renderInfoPage({
          title: `未识别任务_${dayjs().format(Date_Format.Const_Display_By_Second)}`,
        })
        filename = `unknown_type_${dayjs().format(Date_Format.Const_Display_By_Second)}`
    }
    return {
      filename: filename,
      title: pageTitle,
      html: HtmlRender.renderToString(renderResult.htmlEle),
      ele4SinglePage: renderResult.singleEle,
    }
  }

  generatePageHtml(page: Package.Type_Page_Item): Type_Generate_Html {
    let pageTitle = ''
    let filename = ""
    let renderResult
    switch (page.type) {
      case Consts.Const_Type_Article:
        filename = (page as Package.Page_Article).recordList[0].record.id + ""
        pageTitle = (page as Package.Page_Article).recordList[0].record.title
        renderResult = HtmlRender.renderArticle({
          title: pageTitle,
          recordList: page.recordList.map((item) => item.record),
        })
        break
      case Consts.Const_Type_Pin:
        filename = (page as Package.Page_Pin).recordList[0].record.id
        pageTitle = (page as Package.Page_Pin).recordList[0].record.excerpt_title
        renderResult = HtmlRender.renderPin({
          title: pageTitle,
          recordList: page.recordList.map((item) => item.record),
        })
        break
      case Consts.Const_Type_Question:
        filename = (page as Package.Page_Question).recordList[0].record.question.id + ""
        pageTitle = (page as Package.Page_Question).recordList[0].record.question.title
        renderResult = HtmlRender.renderQuestion({
          title: pageTitle,
          recordList: page.recordList.map((item) => item.record),
        })
        break
    }

    return {
      filename: CommonUtil.encodeFilename(filename),
      title: pageTitle,
      html: HtmlRender.renderToString(renderResult.htmlEle),
      ele4SinglePage: renderResult.singleEle,
    }
  }

  generateIndexHtml(recordList: Type_Index_Record[]): Type_Generate_Html {
    let renderResult = HtmlRender.renderIndex({
      title: '目录',
      recordList: recordList,
    })

    return {
      filename: "index",
      title: '目录',
      html: HtmlRender.renderToString(renderResult.htmlEle),
      ele4SinglePage: renderResult.singleEle,
    }
  }

  generateSinglePageHtml(eleList: Type_Generate_Html['ele4SinglePage'][]): string {
    let htmlResult = HtmlRender.generateSinglePageHtml({
      title: '',
      eleList,
    })

    return htmlResult
  }

  async generateEpub({
    imageQuilty,
    epubColumn,
    needGenerateEpub = true,
    needGenerateHtml = false,
    watermark = '',
  }: {
    imageQuilty: TypeTaskConfig.Type_Image_Quilty
    epubColumn: Package.Ebook_Column
    needGenerateEpub?: boolean
    needGenerateHtml?: boolean
    watermark?: string
  }) {
    // 初始化资源, 重置所有静态类变量

    let epubGenerator = new EpubGenerator({
      bookname: epubColumn.bookname,
      imageQuilty,
      needGenerateEpub,
      needGenerateHtml,
      watermark,
    })

    // 单独记录生成的元素, 以便输出成单页
    let ele4SinglePageList: ReactElement[] = []
    this.command.log(`生成问题html列表`)
    let indexRecordList: Type_Index_Record[] = []
    for (let unit of epubColumn.unitList) {
      // 生成信息页
      let { filename, title, html, ele4SinglePage: unitEle4SinglePage } = this.generateUnitInfoHtml(unit)
      ele4SinglePageList.push(unitEle4SinglePage)
      let uri = epubGenerator.addHtml({
        filename,
        title,
        html,
      })
      let unitRecord: Type_Index_Record = {
        title: title,
        uri: uri,
        pageList: [],
      }
      // 生成内容页
      for (let page of unit.pageList) {
        let { filename, title, html, ele4SinglePage: pageEle4SinglePage } = this.generatePageHtml(page)
        ele4SinglePageList.push(pageEle4SinglePage)
        let uri = epubGenerator.addHtml({
          filename,
          title,
          html,
        })
        let pageRecord: Type_Index_Record['pageList'][number] = {
          title: title,
          uri: uri,
        }
        unitRecord.pageList.push(pageRecord)
      }
      indexRecordList.push(unitRecord)
    }
    let indexPage = this.generateIndexHtml(indexRecordList)
    let indexUri = epubGenerator.addIndexHtml({
      filename: indexPage.filename,
      title: indexPage.title,
      html: indexPage.html,
    })

    this.command.log(`生成单一html文件`)
    let singlePageContent = this.generateSinglePageHtml(ele4SinglePageList)
    epubGenerator.generateSinglePageHtml({ html: singlePageContent })

    // 生成电子书
    await epubGenerator.asyncGenerateEpub()

    this.command.log(`自定义电子书${epubColumn.bookname}生成完毕`)
  }

  async generateMarkdown({
    imageQuilty,
    epubColumn,
    watermark = '',
  }: {
    imageQuilty: TypeTaskConfig.Type_Image_Quilty
    epubColumn: Package.Ebook_Column
    watermark?: string
  }) {
    this.command.log(`开始生成 Markdown: ${epubColumn.bookname}`)

    let markdownGenerator = new MarkdownGenerator({ bookname: epubColumn.bookname, imageQuilty, watermark })

    // 收集所有页面内容
    let pages: Array<{
      filename: string
      title: string
      html: string
    }> = []

    for (let unit of epubColumn.unitList) {
      // 添加单元信息页
      let { filename, title, html } = this.generateUnitInfoHtml(unit)
      pages.push({ filename, title, html })

      // 添加内容页
      for (let page of unit.pageList) {
        let { filename, title, html } = this.generatePageHtml(page)
        pages.push({ filename, title, html })
      }
    }

    // 添加索引页
    let indexRecordList: Type_Index_Record[] = []
    for (let unit of epubColumn.unitList) {
      let unitTitle = generateColumnTitle(unit)
      let unitFilename = ''
      // 根据类型生成文件名
      switch (unit.type) {
        case Const_TaskConfig.Const_Task_Type_混合类型:
          unitFilename = `mix_type_${dayjs().format(Date_Format.Const_Display_By_Second)}`
          break
        case Const_TaskConfig.Const_Task_Type_收藏夹:
          unitFilename = `collection_type_${unit.info['id']}`
          break
        case Const_TaskConfig.Const_Task_Type_专栏:
          unitFilename = `column_type_${unit.info['id']}`
          break
        case Const_TaskConfig.Const_Task_Type_话题:
          unitFilename = `topic_type_${unit.info['id']}`
          break
        default:
          unitFilename = `author_type_${unit.info['id']}`
          break
      }
      let unitRecord: Type_Index_Record = {
        title: unitTitle,
        uri: `${unitFilename}.html`,
        pageList: [],
      }
      for (let page of unit.pageList) {
        let pageTitle = ''
        let pageFilename = ''
        switch (page.type) {
          case Consts.Const_Type_Question:
            {
              const questionPage = page as Package.Page_Question
              pageTitle = questionPage.baseInfo.title
              pageFilename = `question_${questionPage.baseInfo.id}`
            }
            break
          case Consts.Const_Type_Article:
            {
              const articlePage = page as Package.Page_Article
              const firstRecord = articlePage.recordList[0]
              pageTitle = firstRecord?.record?.title || ''
              pageFilename = `article_${firstRecord?.record?.id || ''}`
            }
            break
          case Consts.Const_Type_Pin:
            {
              const pinPage = page as Package.Page_Pin
              const firstRecord = pinPage.recordList[0]
              pageTitle = '想法_' + (firstRecord?.record?.id || '')
              pageFilename = `pin_${firstRecord?.record?.id || ''}`
            }
            break
        }
        unitRecord.pageList.push({
          title: pageTitle,
          uri: `${pageFilename}.html`,
        })
      }
      indexRecordList.push(unitRecord)
    }
    let indexPage = this.generateIndexHtml(indexRecordList)
    pages.unshift({
      filename: indexPage.filename,
      title: indexPage.title,
      html: indexPage.html,
    })

    // 生成 Markdown（多文件版）
    this.command.log(`[generateMarkdown] 准备生成 Markdown，页面数: ${pages.length}`)
    await markdownGenerator.generateMarkdown(pages, '')

    // 生成合并版 Markdown
    await markdownGenerator.generateMergedMarkdown(pages, '', epubColumn.bookname)

    this.command.log(`Markdown 生成完成: ${epubColumn.bookname}`)
  }

  async generatePdf({
    imageQuilty,
    epubColumn,
    watermark = '',
  }: {
    imageQuilty: TypeTaskConfig.Type_Image_Quilty
    epubColumn: Package.Ebook_Column
    watermark?: string
  }) {
    this.command.log(`开始生成 PDF: ${epubColumn.bookname}`)

    let pdfGenerator = new PdfGenerator({ bookname: epubColumn.bookname, imageQuilty, watermark })
    await pdfGenerator.init()

    // 分批生成 HTML，避免单个超大 HTML（大量图片）导致 Chrome 内存不足崩溃
    const BATCH_SIZE = 15
    let ele4SinglePageList: ReactElement[] = []
    let htmlBatchList: string[] = []

    const flushBatch = () => {
      if (ele4SinglePageList.length > 0) {
        htmlBatchList.push(this.generateSinglePageHtml(ele4SinglePageList))
        ele4SinglePageList = []
      }
    }

    for (let unit of epubColumn.unitList) {
      let { ele4SinglePage: unitEle4SinglePage } = this.generateUnitInfoHtml(unit)
      ele4SinglePageList.push(unitEle4SinglePage)

      for (let page of unit.pageList) {
        let { ele4SinglePage: pageEle4SinglePage } = this.generatePageHtml(page)
        ele4SinglePageList.push(pageEle4SinglePage)

        if (ele4SinglePageList.length >= BATCH_SIZE) {
          flushBatch()
        }
      }
    }
    flushBatch()

    let pdfPath = path.resolve(PathConfig.pdfOutputPath, `${epubColumn.bookname}.pdf`)
    await pdfGenerator.asyncGeneratePdfByBatches(htmlBatchList, pdfPath)

    this.command.log(`PDF 生成完成: ${pdfPath}`)
  }
}

export default EbookExporter

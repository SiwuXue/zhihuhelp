import ColumnApi from '../../api/single/column'
import MColumn from '../../model/column'
import Base from '../../api/batch/base'
import CommonUtil from '../../library/util/common'
import BatchFetchArticle from '../../api/batch/article'

class BatchFetchColumn extends Base {
  async fetch(id: string) {
    this.log(`开始抓取专栏${id}的数据`)
    this.log(`获取专栏信息`)
    const columnInfo = await ColumnApi.asyncGetColumnInfo(id)
    await MColumn.asyncReplaceColumnInfo(columnInfo)
    this.log(`专栏信息获取完毕`)
    const title = columnInfo.title
    let columnTitle = `${title}(${columnInfo.id ?? id})`
    this.log(`开始抓取文章概要列表`)

    let articleIdList: string[] = []
    let batchFetchArticle = new BatchFetchArticle()

    // 先抓第一页, 文章总数以列表接口返回的 paging.totals 为准
    // (专栏信息接口在部分场景下可能不返回文章数字段, 不能只依赖 columnInfo.articles_count)
    let firstPage = await ColumnApi.asyncGetArticleExcerptPage(id, 0, this.fetchLimit)
    for (let articleExcerpt of firstPage.articleExcerptList) {
      articleIdList.push(`${articleExcerpt.id}`)
    }
    let articleCount = firstPage.total > 0 ? firstPage.total : firstPage.articleExcerptList.length
    this.log(`专栏${columnTitle}下共有${articleCount}篇文章`)
    this.log(`专栏${columnTitle}下第0~${firstPage.articleExcerptList.length}篇文章id抓取完毕`)

    if (firstPage.isEnd === false) {
      if (firstPage.total > 0) {
        // 已知总数, 剩余页并发抓取
        for (let offset = this.fetchLimit; offset < firstPage.total; offset = offset + this.fetchLimit) {
          let asyncTaskFunc = async () => {
            let page = await ColumnApi.asyncGetArticleExcerptPage(id, offset, this.fetchLimit)
            for (let articleExcerpt of page.articleExcerptList) {
              articleIdList.push(`${articleExcerpt.id}`)
            }
            this.log(`专栏${columnTitle}下第${offset}~${offset + page.articleExcerptList.length}篇文章id抓取完毕`)
          }

          CommonUtil.addAsyncTaskFunc({
            asyncTaskFunc,
            needProtect: true,
          })
        }
        await CommonUtil.asyncWaitAllTaskComplete({
          needTTL: true,
        })
      } else {
        // total 缺失时, 按 is_end 逐页顺序抓取
        let offset = this.fetchLimit
        while (true) {
          let page = await ColumnApi.asyncGetArticleExcerptPage(id, offset, this.fetchLimit)
          for (let articleExcerpt of page.articleExcerptList) {
            articleIdList.push(`${articleExcerpt.id}`)
          }
          this.log(`专栏${columnTitle}下第${offset}~${offset + page.articleExcerptList.length}篇文章id抓取完毕`)
          if (page.articleExcerptList.length === 0 || page.isEnd) {
            break
          }
          offset = offset + this.fetchLimit
        }
      }
    }
    this.log(`专栏${columnTitle}下全部文章id抓取完毕`)

    this.log(`开始抓取专栏${columnTitle}下所有文章,共${articleIdList.length}条`)
    await batchFetchArticle.fetchListAndSaveToDb(articleIdList)
    this.log(`专栏${columnTitle}下所有文章抓取完毕`)
  }
}

export default BatchFetchColumn

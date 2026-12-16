import Base from '../../api/single/base'
import TypeColumn from '../../type/zhihu/column'
import TypeArticleExcerpt from '../../type/zhihu/article_excerpt'

/**
 * 新版专栏 id 形如 c_1466363501304700928, 只能走 www.zhihu.com 的 v4 接口;
 * 旧版 slug 专栏(如 zhuanlan.zhihu.com/advancing-react)仍走 zhuanlan 旧接口
 */
function isNewColumnId(columnId: string) {
  return columnId.startsWith('c_')
}

class Column extends Base {
  /**
   * 获取专栏信息
   * @param columnId
   */
  static async asyncGetColumnInfo(columnId: string): Promise<TypeColumn.Record> {
    const isNew = isNewColumnId(columnId)
    const baseUrl = isNew
      ? `https://www.zhihu.com/api/v4/columns/${columnId}`
      : `https://zhuanlan.zhihu.com/api/columns/${columnId}`
    // v4 接口需要显式指定 include 才会返回文章数等字段(登录态下默认响应中不含)
    const config = isNew
      ? {
          include:
            'articles_count,items_count,followers,description,updated,title,image_url,comment_permission,url,created,purchase_count,accept_submission',
        }
      : {}
    const record = await Base.http.get(baseUrl, {
      params: config,
    })
    const columnInfo = record
    // v4 接口用 items_count 表示文章总数, 旧接口用 articles_count, 这里统一补齐
    if (columnInfo?.items_count !== undefined && columnInfo?.articles_count === undefined) {
      columnInfo.articles_count = columnInfo.items_count
    }
    return columnInfo
  }

  /**
   * 获取专栏文章概要列表(含分页信息)
   * @param columnId
   */
  static async asyncGetArticleExcerptPage(
    columnId: string,
    offset = 0,
    limit = 10,
  ): Promise<{
    articleExcerptList: TypeArticleExcerpt.Record[]
    total: number
    isEnd: boolean
  }> {
    const baseUrl = isNewColumnId(columnId)
      ? `https://www.zhihu.com/api/v4/columns/${columnId}/articles`
      : `https://zhuanlan.zhihu.com/api/columns/${columnId}/articles`
    const config = {
      offset,
      limit,
    }
    const record = await Base.http.get(baseUrl, {
      params: config,
    })
    return {
      articleExcerptList: record?.data ?? [],
      total: record?.paging?.totals ?? 0,
      isEnd: record?.paging?.is_end ?? true,
    }
  }
}
export default Column

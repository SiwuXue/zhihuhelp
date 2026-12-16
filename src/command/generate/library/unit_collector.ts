import lodash from 'lodash'
import * as Const_TaskConfig from '../../../constant/task_config'
import TypeTaskConfig from '../../../type/task_config'
import TypeAnswer from '../../../type/zhihu/answer'
import MAuthor from '../../../model/author'
import MAuthorAskQuestion from '../../../model/author_ask_question'
import MActivity from '../../../model/activity'
import MAnswer from '../../../model/answer'
import MArticle from '../../../model/article'
import MTopic from '../../../model/topic'
import MCollection from '../../../model/collection'
import MColumn from '../../../model/column'
import MPin from '../../../model/pin'
import * as Package from '../resource/library/package'
import { Type_Command_Logger } from './ebook_types'

/**
 * 数据收集: 从数据库读取已抓取的数据, 按任务组装为单元(Unit)包
 */
class UnitCollector {
  constructor(private command: Type_Command_Logger) {}

  async asyncGetUnitPackageByFetchTask(
    taskConfig: TypeTaskConfig.Type_Fetch_Task_Config_Item,
  ): Promise<Package.Type_Unit_Item | undefined> {
    let unitPackage: Package.Type_Unit_Item
    let targetId = taskConfig.id
    switch (taskConfig.type) {
      case Const_TaskConfig.Const_Task_Type_用户提问过的所有问题:
      case Const_TaskConfig.Const_Task_Type_用户的所有回答:
      case Const_TaskConfig.Const_Task_Type_销号用户的所有回答:
      case Const_TaskConfig.Const_Task_Type_用户发布的所有想法:
      case Const_TaskConfig.Const_Task_Type_用户发布的所有文章:
      case Const_TaskConfig.Const_Task_Type_用户赞同过的所有文章:
      case Const_TaskConfig.Const_Task_Type_用户赞同过的所有回答:
      case Const_TaskConfig.Const_Task_Type_用户关注过的所有问题: {
        // 提取公共代码
        this.command.log(`获取用户${targetId}信息`)
        let authorInfo = await MAuthor.asyncGetAuthor(targetId)
        if (lodash.isEmpty(authorInfo)) {
          this.command.log(`用户${targetId}信息获取失败, 自动跳过`)
          return
        }
        let userName = `${authorInfo.name}(${targetId})`
        let pageList: Package.Type_Page_Item[] = []
        // 根据任务类别, 收集具体数据
        switch (taskConfig.type) {
          case Const_TaskConfig.Const_Task_Type_用户提问过的所有问题:
            {
              this.command.log(`获取用户${userName}所有提问过的问题`)
              let questionIdList = await MAuthorAskQuestion.asyncGetAuthorAskQuestionIdList(targetId)
              this.command.log(`用户${userName}所有提问过的问题id列表获取完毕`)
              this.command.log(`开始获取用户${userName}所有提问过的问题下的回答列表`)
              for (let questionId of questionIdList) {
                let answerListInAuthorAskQuestion = await MAnswer.asyncGetAnswerListByQuestionIdList([questionId])
                // 问题下没有回答, 则略过问题展示(这样可以将回答相关数据源都收拢到 Answer 表中, 不需要来回更新数据)
                if (answerListInAuthorAskQuestion.length === 0) {
                  this.command.log(`问题${questionId}下没有回答, 自动跳过`)
                  continue
                }
                let questionInfo = answerListInAuthorAskQuestion[0]?.question
                let page = new Package.Page_Question({
                  baseInfo: questionInfo,
                })
                for (let record of answerListInAuthorAskQuestion) {
                  page.add({
                    actionAt: 0,
                    record,
                  })
                }
                pageList.push(page)
              }
              this.command.log(`用户${targetId}所有提问过的问题下的回答列表获取完毕`)
            }
            break
          case Const_TaskConfig.Const_Task_Type_用户的所有回答:
          case Const_TaskConfig.Const_Task_Type_销号用户的所有回答:
            {
              this.command.log(`获取用户${userName}所有回答过的答案`)
              let answerListInAuthorHasAnswer = await MAnswer.asyncGetAnswerListByAuthorUrlToken(targetId)
              for (let item of answerListInAuthorHasAnswer) {
                let page = new Package.Page_Question({
                  baseInfo: item.question,
                })
                page.add({
                  actionAt: 0,
                  record: item,
                })
                pageList.push(page)
              }
            }
            break
          case Const_TaskConfig.Const_Task_Type_用户发布的所有想法:
            {
              this.command.log(`获取用户${userName}所有发表过的想法`)
              let pinListByAuthorPost = await MPin.asyncGetPinListByAuthorUrlToken(targetId)
              for (let item of pinListByAuthorPost) {
                let page = new Package.Page_Pin()
                page.add({
                  actionAt: 0,
                  record: item,
                })
                pageList.push(page)
              }
            }
            break
          case Const_TaskConfig.Const_Task_Type_用户发布的所有文章:
            {
              this.command.log(`获取用户${userName}发表过的所有文章`)
              let articleListByAuthor = await MArticle.asyncGetArticleListByAuthorUrlToken(targetId)
              for (let item of articleListByAuthor) {
                let page = new Package.Page_Article()
                page.add({
                  actionAt: 0,
                  record: item,
                })
                pageList.push(page)
              }
            }
            break
          case Const_TaskConfig.Const_Task_Type_用户赞同过的所有文章:
            {
              this.command.log(`获取用户${userName}赞同过的所有文章id`)
              let articleIdListInAuthorAgreeArticle = await MActivity.asyncGetAllActivityTargetIdList(
                targetId,
                MActivity.VERB_MEMBER_VOTEUP_ARTICLE,
              )
              this.command.log(`用户${userName}赞同过的所有文章id获取完毕`)
              this.command.log(`获取用户${userName}赞同过的所有文章`)
              let articleListInAuthorAgreeArticle = await MArticle.asyncGetArticleList(
                articleIdListInAuthorAgreeArticle,
              )
              for (let item of articleListInAuthorAgreeArticle) {
                let page = new Package.Page_Article()
                page.add({
                  actionAt: 0,
                  record: item,
                })
                pageList.push(page)
              }
            }
            break
          case Const_TaskConfig.Const_Task_Type_用户赞同过的所有回答:
            {
              this.command.log(`获取用户${userName}赞同过的所有回答id`)
              let actionRecordMap = await MActivity.asyncGetAllActionRecordMap(targetId, MActivity.VERB_ANSWER_VOTE_UP)
              this.command.log(`用户${userName}赞同过的所有回答id获取完毕`)
              this.command.log(`获取用户${userName}赞同过的所有回答`)
              let answerListInAuthorAgreeAnswer = await MAnswer.asyncGetAnswerList(Object.keys(actionRecordMap))
              for (let item of answerListInAuthorAgreeAnswer) {
                let page = new Package.Page_Question({
                  baseInfo: item.question,
                })
                let actionAt = actionRecordMap?.[item.id] ?? 0
                page.add({
                  actionAt: actionAt,
                  record: item,
                })
                pageList.push(page)
              }
            }
            break
          case Const_TaskConfig.Const_Task_Type_用户关注过的所有问题:
            {
              this.command.log(`获取用户${userName}关注过的所有问题id`)
              let actionRecordMap = await MActivity.asyncGetAllActionRecordMap(targetId, MActivity.VERB_QUESTION_FOLLOW)
              this.command.log(`用户${userName}关注过的所有问题id获取完毕`)
              this.command.log(`开始获取用户${userName}关注过的所有问题下的回答列表`)
              let questionIdListInAuthorWatchQuestion = Object.keys(actionRecordMap)
              for (let questionId of questionIdListInAuthorWatchQuestion) {
                let answerListInAuthorAskQuestion = await MAnswer.asyncGetAnswerListByQuestionIdList([questionId])
                // 问题下没有回答, 则略过问题展示(这样可以将回答相关数据源都收拢到 Answer 表中, 不需要来回更新数据)
                if (answerListInAuthorAskQuestion.length === 0) {
                  this.command.log(`问题${questionId}下没有回答, 自动跳过`)
                  continue
                }
                let questionInfo = answerListInAuthorAskQuestion[0]?.question

                let page = new Package.Page_Question({
                  baseInfo: questionInfo,
                })
                let actionAt = actionRecordMap?.[questionId] ?? 0
                for (let answer of answerListInAuthorAskQuestion) {
                  page.add({
                    actionAt: actionAt,
                    record: answer,
                  })
                }
                pageList.push(page)
              }
            }
            break
        }
        this.command.log(`用户${userName}数据获取完毕`)
        // 填充单元对象
        unitPackage = new Package.Unit_用户({
          info: authorInfo,
          type: taskConfig.type,
          pageList: pageList,
        })
        return unitPackage
      }
      case Const_TaskConfig.Const_Task_Type_话题: {
        this.command.log(`获取话题${targetId}信息`)
        let topicInfo = await MTopic.asyncGetTopicInfo(targetId)
        if (lodash.isEmpty(topicInfo)) {
          this.command.log(`话题${targetId}信息获取失败, 自动跳过`)
          return
        }
        let topicName = `${topicInfo.name}(${targetId})`
        this.command.log(`获取话题${topicName}下所有精华回答id`)
        let answerIdListInTopic = await MTopic.asyncGetAnswerIdList(targetId)
        this.command.log(`话题${topicName}下精华回答id列表获取完毕`)
        this.command.log(`获取话题${topicName}下精华回答列表`)
        let pageList: Package.Type_Page_Item[] = []
        for (let answerId of answerIdListInTopic) {
          let answerRecord = await MAnswer.asyncGetAnswer(answerId)
          if (lodash.isEmpty(answerRecord)) {
            continue
          }
          let page = new Package.Page_Question({
            baseInfo: answerRecord.question,
          })
          page.add({
            actionAt: 0,
            record: answerRecord,
          })
          pageList.push(page)
        }
        // 填充单元对象
        unitPackage = new Package.Unit_话题({
          info: topicInfo,
          pageList: pageList,
        })
        this.command.log(`话题${topicName}下精华回答列表获取完毕`)
        return unitPackage
      }
      case Const_TaskConfig.Const_Task_Type_收藏夹: {
        this.command.log(`获取收藏夹${targetId}信息`)
        let columnInfo = await MCollection.asyncGetCollectionInfo(targetId)
        if (lodash.isEmpty(columnInfo)) {
          this.command.log(`收藏夹${targetId}信息获取失败, 自动跳过`)
          return
        }
        let columnName = `${columnInfo.title}(${targetId})`
        this.command.log(`获取收藏夹${columnName}下所有收藏`)
        let recordList = await MCollection.asyncGetCollectionRecordList(targetId)
        let pageList: Package.Type_Page_Item[] = []
        // 如果收藏夹中有重复元素, 则合并之
        let questionPageMap: Map<TypeAnswer.Question['id'], Package.Page_Question> = new Map()
        for (let record of recordList) {
          switch (record.record_type) {
            case MCollection.Const_Record_Type_回答:
              {
                let answer = await MAnswer.asyncGetAnswer(record.record_id)
                if (lodash.isEmpty(answer)) {
                  continue
                }
                let page = new Package.Page_Question({
                  baseInfo: answer.question,
                })
                page.add({
                  actionAt: record.record_at,
                  record: answer,
                })
                if (questionPageMap.has(answer.question.id) === false) {
                  // 将page元素保留在map列表中, 方便合并收藏夹中的元素
                  questionPageMap.set(answer.question.id, page)
                  pageList.push(page)
                } else {
                  // 之前已经有过page元素, 则不需要新建元素, 直接复用即可
                  page = questionPageMap.get(answer.question.id) as Package.Page_Question
                  page.add({
                    actionAt: record.record_at,
                    record: answer,
                  })
                }
              }
              break
            case MCollection.Const_Record_Type_想法:
              {
                let pin = await MPin.asyncGetPin(record.record_id)
                if (lodash.isEmpty(pin)) {
                  continue
                }
                let page = new Package.Page_Pin()
                page.add({
                  actionAt: record.record_at,
                  record: pin,
                })
                pageList.push(page)
              }
              break
            case MCollection.Const_Record_Type_文章:
              {
                let article = await MArticle.asyncGetArticle(record.record_id)
                if (lodash.isEmpty(article)) {
                  continue
                }
                let page = new Package.Page_Article()
                page.add({
                  actionAt: record.record_at,
                  record: article,
                })
                pageList.push(page)
              }
              break
            default:
              continue
          }
        }
        // 填充单元对象
        unitPackage = new Package.Unit_收藏夹({
          info: columnInfo,
          pageList: pageList,
        })
        this.command.log(`收藏夹${columnName}下收藏元素列表获取完毕`)
        return unitPackage
      }
      case Const_TaskConfig.Const_Task_Type_专栏: {
        this.command.log(`获取专栏${targetId}信息`)
        let columnInfo = await MColumn.asyncGetColumnInfo(targetId)
        if (lodash.isEmpty(columnInfo)) {
          this.command.log(`专栏${targetId}信息获取失败, 自动跳过`)
          return
        }
        let columnName = `${columnInfo.title}(${targetId})`
        this.command.log(`获取专栏${columnName}下所有文章`)
        let articleListInColumn = await MArticle.asyncGetArticleListByColumnId(targetId)
        let pageList: Package.Type_Page_Item[] = []
        for (let item of articleListInColumn) {
          if (lodash.isEmpty(item)) {
            continue
          }
          let page = new Package.Page_Article()
          page.add({
            record: item,
            actionAt: 0,
          })
          pageList.push(page)
        }
        // 填充单元对象
        unitPackage = new Package.Unit_专栏({
          info: columnInfo,
          pageList: pageList,
        })
        this.command.log(`专栏${columnName}下文章获取完毕`)
        return unitPackage
      }
      case Const_TaskConfig.Const_Task_Type_文章: {
        this.command.log(`获取文章${targetId}`)
        let singleArticle = await MArticle.asyncGetArticle(targetId)
        if (lodash.isEmpty(singleArticle)) {
          this.command.log(`文章${targetId}获取失败, 自动跳过`)
          return
        }
        let pageList: Package.Type_Page_Item[] = []
        let page = new Package.Page_Article()
        page.add({
          record: singleArticle,
          actionAt: 0,
        })
        pageList.push(page)

        // 填充单元对象
        unitPackage = new Package.Unit_混合类型({
          pageList,
        })
        this.command.log(`文章${targetId}获取完毕`)
        return unitPackage
      }
      case Const_TaskConfig.Const_Task_Type_问题: {
        this.command.log(`获取问题${targetId}下的回答列表`)
        let answerListInQuestion = await MAnswer.asyncGetAnswerListByQuestionIdList([targetId])
        if (lodash.isEmpty(answerListInQuestion)) {
          this.command.log(`问题${targetId}获取失败, 自动跳过`)
          return
        }
        let pageList: Package.Type_Page_Item[] = []
        let questionInfo = answerListInQuestion[0]?.question
        let page = new Package.Page_Question({
          baseInfo: questionInfo,
        })
        for (let answer of answerListInQuestion) {
          page.add({
            record: answer,
            actionAt: 0,
          })
        }
        pageList.push(page)
        // 填充单元对象
        unitPackage = new Package.Unit_混合类型({
          pageList,
        })
        this.command.log(`问题${targetId}下的回答列表获取完毕`)
        return unitPackage
      }
      case Const_TaskConfig.Const_Task_Type_回答: {
        this.command.log(`获取回答${targetId}`)
        let singleAnswer = await MAnswer.asyncGetAnswer(targetId)
        if (lodash.isEmpty(singleAnswer)) {
          this.command.log(`回答${targetId}获取失败, 自动跳过`)
          return
        }
        let pageList: Package.Type_Page_Item[] = []
        let questionInfo = singleAnswer?.question
        let page = new Package.Page_Question({
          baseInfo: questionInfo,
        })
        page.add({
          record: singleAnswer,
          actionAt: 0,
        })
        pageList.push(page)
        // 填充单元对象
        unitPackage = new Package.Unit_混合类型({
          pageList,
        })
        this.command.log(`回答${targetId}获取完毕`)
        return unitPackage
      }
      case Const_TaskConfig.Const_Task_Type_想法: {
        this.command.log(`获取想法${targetId}`)
        let singlePin = await MPin.asyncGetPin(targetId)
        if (lodash.isEmpty(singlePin)) {
          this.command.log(`想法${targetId}获取失败, 自动跳过`)
          return
        }
        let pageList: Package.Type_Page_Item[] = []

        let page = new Package.Page_Pin()
        page.add({
          record: singlePin,
          actionAt: 0,
        })
        pageList.push(page)
        // 填充单元对象
        unitPackage = new Package.Unit_混合类型({
          pageList,
        })
        this.command.log(`想法${targetId}获取完毕`)
        return unitPackage
      }
      default:
        this.command.log(`不支持的任务类型:${taskConfig.type}, 自动跳过`)
    }
  }
}

export default UnitCollector

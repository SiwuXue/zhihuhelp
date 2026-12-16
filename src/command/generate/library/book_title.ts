import CommonUtil from '../../../library/util/common'
import * as Date_Format from '../../../constant/date_format'
import * as Const_TaskConfig from '../../../constant/task_config'
import dayjs from 'dayjs'
import * as Package from '../resource/library/package'

/**
 * 根据任务类型, 生成默认电子书名
 * @param unitItem
 * @returns
 */
export function generateColumnTitle(unitItem: Package.Type_Unit_Item) {
  let bookTitle = ''
  switch (unitItem.type) {
    case Const_TaskConfig.Const_Task_Type_混合类型:
      bookTitle = `问答混排_${dayjs().format(Date_Format.Const_Display_By_Second)}`
      break
    case Const_TaskConfig.Const_Task_Type_收藏夹:
      bookTitle = `收藏夹_${unitItem.info['title']}(${unitItem.info['id']})`
      break
    case Const_TaskConfig.Const_Task_Type_专栏:
      bookTitle = `专栏_${unitItem.info['title']}(${unitItem.info['id']})`
      break
    case Const_TaskConfig.Const_Task_Type_话题:
      bookTitle = `话题_${unitItem.info['name']}(${unitItem.info['id']})`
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
        let userName = `用户_${unitItem.info['name']}(${unitItem.info['id']})`
        switch (unitItem.type) {
          case Const_TaskConfig.Const_Task_Type_用户提问过的所有问题:
            bookTitle = `${userName}_提问过的所有问题`
            break
          case Const_TaskConfig.Const_Task_Type_用户的所有回答:
          case Const_TaskConfig.Const_Task_Type_销号用户的所有回答:
            bookTitle = `${userName}_的所有回答`
            break
          case Const_TaskConfig.Const_Task_Type_用户发布的所有文章:
            bookTitle = `${userName}_发布的所有文章`
            break
          case Const_TaskConfig.Const_Task_Type_用户发布的所有想法:
            bookTitle = `${userName}_发布的所有想法`
            break
          case Const_TaskConfig.Const_Task_Type_用户赞同过的所有回答:
            bookTitle = `${userName}_赞同过的所有回答`
            break
          case Const_TaskConfig.Const_Task_Type_用户赞同过的所有文章:
            bookTitle = `${userName}_赞同过的所有文章`
            break
          case Const_TaskConfig.Const_Task_Type_用户关注过的所有问题:
            bookTitle = `${userName}_关注过的所有问题`
            break
          default:
            bookTitle = `${userName}`
        }
      }
      break
    default:
      bookTitle = `未识别任务_${dayjs().format(Date_Format.Const_Display_By_Second)}`
  }
  return CommonUtil.encodeFilename(bookTitle)
}

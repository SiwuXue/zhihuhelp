import { ReactElement } from 'react'

/**
 * 生成html
 */
export type Type_Generate_Html = {
  // 文件名
  filename: string
  // 页面标题
  title: string
  // 正常html
  html: string
  // 用于渲染单页的html
  ele4SinglePage: ReactElement
}

/**
 * 生成目录
 */
export type Type_Index_Record = {
  title: string
  uri: string
  pageList: {
    title: string
    uri: string
  }[]
}

/**
 * 生成/收集阶段命令日志接口(与 Base 的 log/warn 兼容)
 */
export type Type_Command_Logger = {
  log: (...argumentList: any[]) => Promise<void> | void
  warn: (...argumentList: any[]) => Promise<void> | void
}

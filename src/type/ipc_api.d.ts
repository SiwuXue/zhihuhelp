/**
 * 主进程与渲染进程(preload)共享的 IPC 接口契约
 * 该文件只包含类型声明, 被主进程 preload 与前端 renderer 共用
 */

export type Type_Ipc_Dir_Stats = {
  exists: boolean
  sizeBytes: number
  fileCount: number
}

export type Type_Ipc_Task_Status = {
  isRunning: boolean
  isPaused: boolean
}

export type Type_Ipc_Pause_Result = {
  isPaused: boolean
}

export type Type_Ipc_Open_External_Param = {
  uri: string
}

export type Type_Ipc_Task_Config = {
  fetchTaskList: any[]
  generateConfig: any
  requestConfig: any
}

export type Type_Ipc_Start_Task_Param = {
  config: Type_Ipc_Task_Config
}

export type Type_Ipc_Task_Default_Title_Param = {
  taskType: string
  taskId: string
}

export type Type_Ipc_Zhihu_Http_Get_Param = {
  url: string
  params?: { [key: string]: any }
}

export type Type_Ipc_Db_Record_Type = 'answer' | 'pin' | 'article'

export type Type_Ipc_Db_Record_Type_Filter = Type_Ipc_Db_Record_Type | 'all'

export type Type_Ipc_Db_Summary_Info = {
  answer: number
  question: number
  pin: number
  article: number
  author: number
  topic: number
  collection: number
  column: number
}

export type Type_Ipc_Exported_Item = {
  format: string
  exportedAt: number
}

export type Type_Ipc_Db_Record_Item = {
  recordType: Type_Ipc_Db_Record_Type
  recordId: string
  title: string
  authorName: string
  sourceTitle: string
  voteupCount: number
  commentCount: number
  imgCount: number
  createdAt: number
  exportedList: Type_Ipc_Exported_Item[]
}

export type Type_Ipc_Db_Record_List_Param = {
  pageNo?: number
  pageSize?: number
  recordType?: Type_Ipc_Db_Record_Type_Filter
  keyword?: string
}

export type Type_Ipc_Db_Record_List_Result = {
  total: number
  recordList: Type_Ipc_Db_Record_Item[]
}

export type Type_Ipc_Export_Db_Record_Param_Item = {
  recordType: Type_Ipc_Db_Record_Type
  recordId: string
}

export type Type_Ipc_Export_Db_Records_Param = {
  recordList: Type_Ipc_Export_Db_Record_Param_Item[]
  formats: string[]
  bookname?: string
  force?: boolean
}

export type Type_Ipc_Export_Db_Records_Conflict = Type_Ipc_Export_Db_Record_Param_Item & {
  format: string
  exportedAt: number
}

export type Type_Ipc_Export_Db_Records_Result = {
  status: 'success' | 'failed' | 'busy' | 'needConfirm'
  message?: string
  conflictList?: Type_Ipc_Export_Db_Records_Conflict[]
}

export type Type_Ipc_Storage_Summary = {
  database: Type_Ipc_Dir_Stats & {
    answer: number
    pin: number
    article: number
  }
  media: Type_Ipc_Dir_Stats
  cache: Type_Ipc_Dir_Stats
  output: Type_Ipc_Dir_Stats
  totalSizeBytes: number
}

export type Type_Ipc_Clean_Setting = {
  autoCleanEnabled: boolean
  dbRetainDays: number
  imgCacheRetainDays: number
  lastCleanAt: number | null
}

export type Type_Ipc_Clean_Status = {
  setting: Type_Ipc_Clean_Setting
  threshold: number
  expiredCount: {
    answer: number
    pin: number
    article: number
  }
}

export type Type_Ipc_Save_Clean_Settings_Param = {
  autoCleanEnabled: boolean
  dbRetainDays: number
  imgCacheRetainDays?: number
}

export type Type_Ipc_Run_Clean_Now_Result = {
  status: 'success' | 'busy' | 'failed'
  message?: string
}

export type Type_Ipc_Open_Storage_Dir_Param = {
  target: 'db' | 'media' | 'cache' | 'output'
}

export type Type_Ipc_Task_Progress_Data = {
  message: string
  timestamp: number
}

export type Type_Ipc_Unsubscribe = () => void

export interface IElectronAPI {
  'get-task-default-title': (params: Type_Ipc_Task_Default_Title_Param) => Promise<string>
  'get-common-config': () => Promise<any>
  'get-app-version': () => Promise<string>
  'open-external': (params: Type_Ipc_Open_External_Param) => Promise<boolean>
  'start-customer-task': (params: Type_Ipc_Start_Task_Param) => Promise<string>
  'pause-task': () => Promise<Type_Ipc_Pause_Result>
  'resume-task': () => Promise<Type_Ipc_Pause_Result>
  'get-task-status': () => Promise<Type_Ipc_Task_Status>
  'zhihu-http-get': (params: Type_Ipc_Zhihu_Http_Get_Param) => Promise<any>
  'open-output-dir': () => Promise<void>
  'open-devtools': () => Promise<boolean>
  'clear-all-session-storage': () => Promise<boolean>
  'get-db-summary-info': () => Promise<Type_Ipc_Db_Summary_Info>
  'get-db-record-list': (params?: Type_Ipc_Db_Record_List_Param) => Promise<Type_Ipc_Db_Record_List_Result>
  'export-db-records': (params: Type_Ipc_Export_Db_Records_Param) => Promise<Type_Ipc_Export_Db_Records_Result>
  'get-storage-summary': () => Promise<Type_Ipc_Storage_Summary>
  'get-clean-status': () => Promise<Type_Ipc_Clean_Status>
  'save-clean-settings': (params: Type_Ipc_Save_Clean_Settings_Param) => Promise<Type_Ipc_Clean_Setting>
  'run-clean-now': () => Promise<Type_Ipc_Run_Clean_Now_Result>
  'open-storage-dir': (params: Type_Ipc_Open_Storage_Dir_Param) => Promise<boolean>
  'on-task-progress': (callback: (data: Type_Ipc_Task_Progress_Data) => void) => Type_Ipc_Unsubscribe
  'get-log-content': () => Promise<string>
  'clear-log-content': () => Promise<string>
  'open-js-rpc-window-devtools': () => Promise<boolean>
}

import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'
import type { IElectronAPI, Type_Ipc_Task_Progress_Data } from './type/ipc_api'

const electronAPI: IElectronAPI = {
  'get-task-default-title': (params) => ipcRenderer.invoke('get-task-default-title', params),
  'get-common-config': () => ipcRenderer.invoke('get-common-config'),
  'get-app-version': () => ipcRenderer.invoke('get-app-version'),
  'open-external': (params) => ipcRenderer.invoke('open-external', params),
  'start-customer-task': (params) => ipcRenderer.invoke('start-customer-task', params),
  'pause-task': () => ipcRenderer.invoke('pause-task'),
  'resume-task': () => ipcRenderer.invoke('resume-task'),
  'get-task-status': () => ipcRenderer.invoke('get-task-status'),
  'zhihu-http-get': (params) => ipcRenderer.invoke('zhihu-http-get', params),
  'open-output-dir': () => ipcRenderer.invoke('open-output-dir'),
  'open-devtools': () => ipcRenderer.invoke('open-devtools'),
  'clear-all-session-storage': () => ipcRenderer.invoke('clear-all-session-storage'),
  'get-db-summary-info': () => ipcRenderer.invoke('get-db-summary-info'),
  'get-db-record-list': (params) => ipcRenderer.invoke('get-db-record-list', params),
  'export-db-records': (params) => ipcRenderer.invoke('export-db-records', params),
  'get-storage-summary': () => ipcRenderer.invoke('get-storage-summary'),
  'get-clean-status': () => ipcRenderer.invoke('get-clean-status'),
  'save-clean-settings': (params) => ipcRenderer.invoke('save-clean-settings', params),
  'run-clean-now': () => ipcRenderer.invoke('run-clean-now'),
  'open-storage-dir': (params) => ipcRenderer.invoke('open-storage-dir', params),
  'on-task-progress': (callback) => {
    const listener = (_event: IpcRendererEvent, data: Type_Ipc_Task_Progress_Data) => callback(data)
    ipcRenderer.on('task-progress', listener)
    // 返回取消订阅函数
    return () => ipcRenderer.removeListener('task-progress', listener)
  },
  'get-log-content': async () => {
    const res = await ipcRenderer.invoke('get-log-content')
    return res
  },
  'clear-log-content': () => ipcRenderer.invoke('clear-log-content'),
  'open-js-rpc-window-devtools': () => ipcRenderer.invoke('open-js-rpc-window-devtools'),
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

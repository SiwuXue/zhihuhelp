/**
 * 渲染进程访问主进程 IPC 的类型化封装
 * 接口契约来自共享的 src/type/ipc_api.d.ts (通过 Window.electronAPI 声明)
 */

type ElectronAPI = Window['electronAPI']

function api(): ElectronAPI {
    return window.electronAPI
}

/**
 * 判断当前主进程是否已暴露某个 IPC 方法(用于前端热更新后旧主进程的兼容判断)
 */
export function hasElectronMethod<K extends keyof ElectronAPI>(method: K): boolean {
    return typeof window.electronAPI?.[method] === 'function'
}

export const electronApi = {
    getTaskDefaultTitle: (params: Parameters<ElectronAPI['get-task-default-title']>[0]) =>
        api()['get-task-default-title'](params),
    getCommonConfig: () => api()['get-common-config'](),
    getAppVersion: () => api()['get-app-version'](),
    openExternal: (params: Parameters<ElectronAPI['open-external']>[0]) => api()['open-external'](params),
    startCustomerTask: (params: Parameters<ElectronAPI['start-customer-task']>[0]) =>
        api()['start-customer-task'](params),
    pauseTask: () => api()['pause-task'](),
    resumeTask: () => api()['resume-task'](),
    getTaskStatus: () => api()['get-task-status'](),
    zhihuHttpGet: (params: Parameters<ElectronAPI['zhihu-http-get']>[0]) => api()['zhihu-http-get'](params),
    openOutputDir: () => api()['open-output-dir'](),
    openDevtools: () => api()['open-devtools'](),
    clearAllSessionStorage: () => api()['clear-all-session-storage'](),
    getDbSummaryInfo: () => api()['get-db-summary-info'](),
    getDbRecordList: (params?: Parameters<ElectronAPI['get-db-record-list']>[0]) =>
        api()['get-db-record-list'](params),
    exportDbRecords: (params: Parameters<ElectronAPI['export-db-records']>[0]) =>
        api()['export-db-records'](params),
    getStorageSummary: () => api()['get-storage-summary'](),
    getCleanStatus: () => api()['get-clean-status'](),
    saveCleanSettings: (params: Parameters<ElectronAPI['save-clean-settings']>[0]) =>
        api()['save-clean-settings'](params),
    runCleanNow: () => api()['run-clean-now'](),
    openStorageDir: (params: Parameters<ElectronAPI['open-storage-dir']>[0]) =>
        api()['open-storage-dir'](params),
    onTaskProgress: (callback: Parameters<ElectronAPI['on-task-progress']>[0]) =>
        api()['on-task-progress'](callback),
    getLogContent: () => api()['get-log-content'](),
    clearLogContent: () => api()['clear-log-content'](),
    openJsRpcWindowDevtools: () => api()['open-js-rpc-window-devtools'](),
}

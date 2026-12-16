import type { IElectronAPI } from './type/ipc_api'

declare global {
  interface Window {
    electronAPI: IElectronAPI
  }
}

export type { IElectronAPI }

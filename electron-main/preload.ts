import { contextBridge, ipcRenderer } from 'electron'

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Environment variables
  getEnv: (key: string) => ipcRenderer.invoke('get-env', key),

  // Browser controls
  openDevTools: () => ipcRenderer.invoke('open-devtools'),

  // Window controls
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  maximizeWindow: () => ipcRenderer.invoke('window:maximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),

  // Database operations
  db: {
    getSubmissions: (userId: string) => ipcRenderer.invoke('db:get-submissions', userId),
    saveSubmission: (submission: any) => ipcRenderer.invoke('db:save-submission', submission),
    getUserProfile: (userId: string) => ipcRenderer.invoke('db:get-profile', userId),
    saveUserProfile: (profile: any) => ipcRenderer.invoke('db:save-profile', profile),
    saveProfile: (profile: any) => ipcRenderer.invoke('db:save-profile', profile),
    getContests: (userId: string) => ipcRenderer.invoke('db:get-contests', userId),
    saveContest: (contest: any) => ipcRenderer.invoke('db:save-contest', contest),
    query: (sql: string, params?: any[]) => ipcRenderer.invoke('db:query', sql, params),
  },

  // Code capture events
  onCodeCaptured: (callback: (data: any) => void) => {
    ipcRenderer.on('code-captured', (event, data) => callback(data))
  },

  // Contest detection
  onContestStatusChanged: (callback: (status: any) => void) => {
    ipcRenderer.on('contest-status-changed', (event, status) => callback(status))
  },

  // Compiler
  compile: (code: string, language: string) => ipcRenderer.invoke('compile', code, language),
  run: (executable: string, input: string) => ipcRenderer.invoke('run', executable, input),

  // Playwright browser automation
  playwright: {
    navigate: (tabId: string, url: string) => ipcRenderer.invoke('playwright:navigate', tabId, url),
    getPageInfo: (tabId: string) => ipcRenderer.invoke('playwright:getPageInfo', tabId),
    screenshot: (tabId: string) => ipcRenderer.invoke('playwright:screenshot', tabId),
    execute: (tabId: string, script: string) => ipcRenderer.invoke('playwright:execute', tabId, script),
    getContent: (tabId: string) => ipcRenderer.invoke('playwright:getContent', tabId),
    closePage: (tabId: string) => ipcRenderer.invoke('playwright:closePage', tabId),
    click: (tabId: string, selector: string) => ipcRenderer.invoke('playwright:click', tabId, selector),
    type: (tabId: string, selector: string, text: string) => ipcRenderer.invoke('playwright:type', tabId, selector, text),
    waitForSelector: (tabId: string, selector: string, timeout?: number) => ipcRenderer.invoke('playwright:waitForSelector', tabId, selector, timeout),
  },
})

// Type declarations for TypeScript
declare global {
  interface Window {
    electronAPI: {
      getEnv: (key: string) => Promise<string | undefined>
      openDevTools: () => Promise<void>
      db: {
        getSubmissions: (userId: string) => Promise<any[]>
        saveSubmission: (submission: any) => Promise<void>
        getUserProfile: (userId: string) => Promise<any>
        saveUserProfile: (profile: any) => Promise<void>
        saveProfile: (profile: any) => Promise<void>
        getContests: (userId: string) => Promise<any[]>
        saveContest: (contest: any) => Promise<void>
        query: (sql: string, params?: any[]) => Promise<any>
      }
      onCodeCaptured: (callback: (data: any) => void) => void
      onContestStatusChanged: (callback: (status: any) => void) => void
      compile: (code: string, language: string) => Promise<any>
      run: (executable: string, input: string) => Promise<any>
      playwright: {
        navigate: (tabId: string, url: string) => Promise<any>
        getPageInfo: (tabId: string) => Promise<any>
        screenshot: (tabId: string) => Promise<any>
        execute: (tabId: string, script: string) => Promise<any>
        getContent: (tabId: string) => Promise<any>
        closePage: (tabId: string) => Promise<any>
        click: (tabId: string, selector: string) => Promise<any>
        type: (tabId: string, selector: string, text: string) => Promise<any>
        waitForSelector: (tabId: string, selector: string, timeout?: number) => Promise<any>
      }
    }
  }
}

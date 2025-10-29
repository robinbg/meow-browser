// Safe version that writes logs to file for debugging
import fs from 'fs'

const logFile = 'I:\\MeowBrowser\\main-safe-log.txt'

function safeLog(msg: string) {
  try {
    fs.appendFileSync(logFile, `${new Date().toISOString()} - ${msg}\n`)
  } catch (e) {
    // Can't log
  }
}

// Initialize log
try {
  fs.writeFileSync(logFile, `=== Main Safe Start ${new Date().toISOString()} ===\n`)
} catch (e) {
  // Can't initialize
}

safeLog('Importing electron...')

import { app, BrowserWindow } from 'electron'
import path from 'path'

safeLog('Electron imported successfully')
safeLog(`App type: ${typeof app}`)
safeLog(`App.whenReady type: ${typeof app?.whenReady}`)

// Set paths
const customAppDataPath = 'I:\\MeowBrowser\\AppData'

safeLog('Setting paths...')

if (app && typeof app.setPath === 'function') {
  try {
    app.setPath('userData', customAppDataPath)
    app.setPath('temp', 'I:\\MeowBrowser\\Temp')
    safeLog('Paths set successfully')
  } catch (error) {
    safeLog(`ERROR setting paths: ${error}`)
  }
} else {
  safeLog(`ERROR: app not available! Type: ${typeof app}`)
}

const __dirname = path.dirname(__filename)
let mainWindow: BrowserWindow | null = null

function createWindow() {
  safeLog('Creating window...')

  try {
    mainWindow = new BrowserWindow({
      width: 800,
      height: 600,
      show: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    })

    safeLog('Window created')

    // Load index.html
    const indexPath = path.join(__dirname, '../dist/index.html')
    safeLog(`Loading from: ${indexPath}`)

    mainWindow.loadFile(indexPath)
      .then(() => {
        safeLog('Index loaded successfully')
      })
      .catch((err) => {
        safeLog(`ERROR loading index: ${err}`)
      })

    mainWindow.on('closed', () => {
      safeLog('Window closed')
      mainWindow = null
    })
  } catch (error) {
    safeLog(`ERROR creating window: ${error}`)
  }
}

safeLog('Waiting for app ready...')

app.whenReady()
  .then(() => {
    safeLog('App ready!')
    createWindow()
  })
  .catch((err) => {
    safeLog(`ERROR in whenReady: ${err}`)
  })

app.on('window-all-closed', () => {
  safeLog('All windows closed')
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  safeLog('App activated')
  if (mainWindow === null) {
    createWindow()
  }
})

safeLog('Main script loaded')

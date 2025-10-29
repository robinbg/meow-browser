// Minimal test version to debug window display issue
import { app, BrowserWindow } from 'electron'
import fs from 'fs'

// Set paths to I drive to avoid C drive space issues
const customAppDataPath = 'I:\\MeowBrowser\\AppData'
const customTempPath = 'I:\\MeowBrowser\\Temp'
const logFilePath = 'I:\\MeowBrowser\\test-log.txt'

// Log function that writes to file
function log(message: string) {
  const timestamp = new Date().toISOString()
  const logMessage = `[${timestamp}] ${message}\n`
  try {
    fs.appendFileSync(logFilePath, logMessage)
    console.log(message)
  } catch (error) {
    console.error('Failed to write log:', error)
  }
}

log('[Test] ===== Starting Test =====')
log('[Test] Setting paths...')

try {
  app.setPath('userData', customAppDataPath)
  app.setPath('temp', customTempPath)
  log('[Test] userData path: ' + app.getPath('userData'))
  log('[Test] temp path: ' + app.getPath('temp'))
} catch (error) {
  log('[Test] ERROR setting paths: ' + error)
}

let mainWindow: BrowserWindow | null = null

function createWindow() {
  log('[Test] Creating window...')

  try {
    mainWindow = new BrowserWindow({
      width: 800,
      height: 600,
      show: false, // Don't show until ready
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    })

    log('[Test] Window object created')

    // Load a simple URL for testing
    mainWindow.loadURL('https://www.google.com')
      .then(() => {
        log('[Test] URL loaded successfully')
      })
      .catch((err) => {
        log('[Test] Failed to load URL: ' + err)
      })

    mainWindow.once('ready-to-show', () => {
      log('[Test] Window ready to show')
      if (mainWindow) {
        mainWindow.show()
        log('[Test] Window.show() called')
      }
    })

    mainWindow.on('closed', () => {
      log('[Test] Window closed')
      mainWindow = null
    })

    log('[Test] Window setup complete')
  } catch (error) {
    log('[Test] ERROR creating window: ' + error)
  }
}

app.whenReady().then(() => {
  log('[Test] App is ready')
  try {
    createWindow()
  } catch (error) {
    log('[Test] ERROR in createWindow: ' + error)
  }
}).catch((error) => {
  log('[Test] ERROR in whenReady: ' + error)
})

app.on('window-all-closed', () => {
  log('[Test] All windows closed')
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  log('[Test] App activated')
  if (mainWindow === null) {
    createWindow()
  }
})

log('[Test] Main script loaded')

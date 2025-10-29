// Fixed version using proper imports and error handling
import { app, BrowserWindow } from 'electron'
import { writeFileSync, appendFileSync } from 'fs'

const logFile = 'I:\\MeowBrowser\\test-fixed-log.txt'

function safeLog(msg: string) {
  try {
    appendFileSync(logFile, `${new Date().toISOString()} - ${msg}\n`)
  } catch (e) {
    // Ignore write errors
  }
}

// Initialize log file
try {
  writeFileSync(logFile, `=== Test Fixed Start at ${new Date().toISOString()} ===\n`)
} catch (e) {
  // Can't log if this fails
}

safeLog('Script loaded')

// Don't call setPath before app is ready - this might cause issues
safeLog('Waiting for app ready...')

app.whenReady()
  .then(() => {
    safeLog('App is ready!')

    // Now it's safe to set paths
    try {
      app.setPath('userData', 'I:\\MeowBrowser\\AppData')
      app.setPath('temp', 'I:\\MeowBrowser\\Temp')
      safeLog(`Paths set: userData=${app.getPath('userData')}, temp=${app.getPath('temp')}`)
    } catch (e) {
      safeLog(`Error setting paths: ${e}`)
    }

    // Create window
    try {
      const win = new BrowserWindow({
        width: 800,
        height: 600,
        show: true,  // Show immediately for testing
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true
        }
      })

      safeLog('Window created')

      win.loadURL('https://www.google.com')
        .then(() => {
          safeLog('URL loaded successfully')
        })
        .catch((err) => {
          safeLog(`Error loading URL: ${err}`)
        })

      win.on('closed', () => {
        safeLog('Window closed')
      })
    } catch (e) {
      safeLog(`Error creating window: ${e}`)
    }
  })
  .catch((err) => {
    safeLog(`Error in whenReady: ${err}`)
  })

app.on('window-all-closed', () => {
  safeLog('All windows closed, quitting')
  app.quit()
})

safeLog('Script initialization complete')

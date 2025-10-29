// Debug version to see what electron module contains
import fs from 'fs'

const logFile = 'I:\\MeowBrowser\\debug-log.txt'

try {
  fs.writeFileSync(logFile, '=== Debug Start ===\n')

  fs.appendFileSync(logFile, 'About to require electron...\n')

  const electron = require('electron')

  fs.appendFileSync(logFile, `Electron type: ${typeof electron}\n`)
  fs.appendFileSync(logFile, `Electron: ${JSON.stringify(Object.keys(electron || {}))}\n`)

  if (electron && electron.app) {
    fs.appendFileSync(logFile, 'electron.app exists!\n')

    electron.app.setPath('userData', 'I:\\MeowBrowser\\AppData')
    electron.app.setPath('temp', 'I:\\MeowBrowser\\Temp')

    fs.appendFileSync(logFile, 'Paths set successfully\n')

    electron.app.whenReady().then(() => {
      fs.appendFileSync(logFile, 'App ready!\n')

      const win = new electron.BrowserWindow({
        width: 800,
        height: 600
      })

      fs.appendFileSync(logFile, 'Window created!\n')
      win.loadURL('https://www.google.com')
    })
  } else {
    fs.appendFileSync(logFile, `ERROR: electron.app is undefined! electron = ${electron}\n`)
  }
} catch (error) {
  fs.appendFileSync(logFile, `ERROR: ${error}\n${error.stack}\n`)
}

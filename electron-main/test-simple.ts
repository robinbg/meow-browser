// Ultra-simple test to verify script execution
import fs from 'fs'

// Try to write immediately
try {
  fs.writeFileSync('I:\\MeowBrowser\\test-simple.txt', 'Script started!\n')
} catch (e) {
  // Silent fail
}

import { app, BrowserWindow } from 'electron'

fs.appendFileSync('I:\\MeowBrowser\\test-simple.txt', 'Electron imported\n')

app.setPath('userData', 'I:\\MeowBrowser\\AppData')
app.setPath('temp', 'I:\\MeowBrowser\\Temp')

fs.appendFileSync('I:\\MeowBrowser\\test-simple.txt', 'Paths set\n')

app.whenReady().then(() => {
  fs.appendFileSync('I:\\MeowBrowser\\test-simple.txt', 'App ready!\n')

  const win = new BrowserWindow({
    width: 800,
    height: 600
  })

  fs.appendFileSync('I:\\MeowBrowser\\test-simple.txt', 'Window created\n')

  win.loadURL('https://www.google.com')

  fs.appendFileSync('I:\\MeowBrowser\\test-simple.txt', 'URL loading...\n')
})

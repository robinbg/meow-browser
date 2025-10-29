// Ultra minimal CommonJS test - no TypeScript, no imports, just pure JS
const fs = require('fs')

// Write BEFORE any electron stuff
fs.writeFileSync('I:\\MeowBrowser\\ultra-minimal-log.txt', 'Script started!\n')

const { app, BrowserWindow } = require('electron')

fs.appendFileSync('I:\\MeowBrowser\\ultra-minimal-log.txt', 'Electron required\n')

app.whenReady().then(() => {
  fs.appendFileSync('I:\\MeowBrowser\\ultra-minimal-log.txt', 'App ready\n')

  const win = new BrowserWindow({ width: 800, height: 600 })

  fs.appendFileSync('I:\\MeowBrowser\\ultra-minimal-log.txt', 'Window created\n')

  win.loadURL('https://www.google.com')
})

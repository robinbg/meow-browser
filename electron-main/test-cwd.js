// Test writing to current working directory
const fs = require('fs')
const path = require('path')

// Get current working directory
const cwd = process.cwd()

// Write to CWD
fs.writeFileSync(path.join(cwd, 'TEST_OUTPUT.txt'), 'CWD: ' + cwd + '\nScript ran!\n')

// Also try Windows Temp
try {
  const tempLog = path.join(process.env.TEMP || 'C:\\Windows\\Temp', 'meow-test.txt')
  fs.writeFileSync(tempLog, 'Temp log at: ' + new Date().toISOString() + '\n')
} catch (e) {
  // ignore
}

const { app, BrowserWindow } = require('electron')

app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 800, height: 600 })
  win.loadURL('https://www.google.com')

  fs.appendFileSync(path.join(cwd, 'TEST_OUTPUT.txt'), 'Window created!\n')
})

import { app, BrowserWindow, ipcMain, session } from 'electron'
import path from 'path'
import dotenv from 'dotenv'
import { registerDatabaseHandlers } from './database'

// Load environment variables
dotenv.config()

// Set app data path to I drive to avoid C drive space issues
// Check if app is available before setting paths
const customAppDataPath = 'I:\\MeowBrowser\\AppData'

// Only set paths if app is properly loaded
if (app && typeof app.setPath === 'function') {
  try {
    app.setPath('userData', customAppDataPath)
    app.setPath('temp', 'I:\\MeowBrowser\\Temp')
    console.log('[Main] App data path set to:', customAppDataPath)
  } catch (error) {
    console.error('[Main] Failed to set app paths:', error)
  }
} else {
  console.error('[Main] ERROR: Electron app not properly loaded!', typeof app)
}

// __dirname is available in CommonJS, Vite will handle this correctly
const __dirname = path.dirname(__filename)

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    frame: false, // 完全移除窗口边框，支持自定义拖动区域
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false, // Allow loading content from any origin
      allowRunningInsecureContent: false,
      webviewTag: true // Enable <webview> tag
    }
  })

  // Load the app
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    // In production, load from the dist folder
    const indexPath = path.join(__dirname, '../dist/index.html')
    console.log('[Main] Loading index.html from:', indexPath)
    mainWindow.loadFile(indexPath).catch(err => {
      console.error('[Main] Failed to load index.html:', err)
    })
    // Open DevTools
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow?.webContents.openDevTools()
    })
  }

  // Inject content scripts into web pages
  mainWindow.webContents.on('did-navigate', (event, url) => {
    injectContentScripts(mainWindow!, url)
  })

  // Listen for webview crashes
  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error('[Main] Render process gone:', details)
  })

  mainWindow.webContents.on('crashed', (event) => {
    console.error('[Main] WebContents crashed')
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function injectContentScripts(window: BrowserWindow, url: string) {
  // Inject scripts based on the URL
  if (url.includes('codeforces.com')) {
    window.webContents.executeJavaScript(`
      // Codeforces content script will be injected here
      console.log('[Meow Browser] Injected into Codeforces');
    `)
  } else if (url.includes('luogu.com.cn')) {
    window.webContents.executeJavaScript(`
      console.log('[Meow Browser] Injected into Luogu');
    `)
  }
}

// App lifecycle
app.whenReady().then(() => {
  // Register database handlers first
  registerDatabaseHandlers()

  // Set up session to allow all origins - BEFORE creating window
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': ["default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;"]
      }
    })
  })

  // Enable webview permissions for the persist:meow partition
  const meowSession = session.fromPartition('persist:meow')
  meowSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': ["default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;"]
      }
    })
  })

  // Set webview permission handler
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    // Grant all permissions for webviews
    callback(true)
  })

  meowSession.setPermissionRequestHandler((webContents, permission, callback) => {
    // Grant all permissions for webviews
    callback(true)
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC Handlers
ipcMain.handle('get-env', (event, key: string) => {
  return process.env[key]
})

ipcMain.handle('open-devtools', () => {
  mainWindow?.webContents.openDevTools()
})

// Window control handlers
ipcMain.handle('window:minimize', () => {
  mainWindow?.minimize()
})

ipcMain.handle('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})

ipcMain.handle('window:close', () => {
  mainWindow?.close()
})

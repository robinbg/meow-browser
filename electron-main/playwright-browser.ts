/**
 * Playwright Browser Service
 * Manages Playwright browser instances for AI-driven automation
 */
import { ipcMain } from 'electron'
import type { Browser, BrowserContext, Page } from 'playwright'

let browser: Browser | null = null
let context: BrowserContext | null = null
let pages: Map<string, Page> = new Map()
let playwrightModule: any = null

/**
 * Load Playwright module dynamically
 */
async function loadPlaywright() {
  if (playwrightModule) {
    return playwrightModule
  }

  try {
    playwrightModule = await import('playwright')
    console.log('[Playwright] Module loaded')
    return playwrightModule
  } catch (error) {
    console.error('[Playwright] Failed to load module:', error)
    throw new Error('Playwright module not available. Please install with: npm install playwright')
  }
}

/**
 * Initialize Playwright browser
 */
export async function initializeBrowser() {
  if (browser) {
    return browser
  }

  try {
    console.log('[Playwright] Launching browser...')
    const { chromium } = await loadPlaywright()

    browser = await chromium.launch({
      headless: false, // Show browser window for debugging
      args: [
        '--disable-blink-features=AutomationControlled',
        '--no-sandbox'
      ]
    })

    // Create persistent context with user data
    context = await browser.newContext({
      viewport: { width: 1600, height: 1000 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    })

    console.log('[Playwright] Browser initialized')
    return browser
  } catch (error) {
    console.error('[Playwright] Failed to initialize:', error)
    throw error
  }
}

/**
 * Get or create a page for a tab
 */
async function getOrCreatePage(tabId: string): Promise<Page> {
  if (pages.has(tabId)) {
    return pages.get(tabId)!
  }

  if (!context) {
    await initializeBrowser()
  }

  const page = await context!.newPage()
  pages.set(tabId, page)

  // Listen for page events
  page.on('load', () => {
    console.log(`[Playwright] Page loaded: ${page.url()}`)
  })

  return page
}

/**
 * Register IPC handlers for Playwright operations
 */
export function registerPlaywrightHandlers() {
  // Navigate to URL
  ipcMain.handle('playwright:navigate', async (event, tabId: string, url: string) => {
    try {
      const page = await getOrCreatePage(tabId)
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      return {
        success: true,
        url: page.url(),
        title: await page.title()
      }
    } catch (error: any) {
      console.error('[Playwright] Navigation error:', error)
      return { success: false, error: error.message }
    }
  })

  // Get page info
  ipcMain.handle('playwright:getPageInfo', async (event, tabId: string) => {
    try {
      const page = pages.get(tabId)
      if (!page) {
        return { success: false, error: 'Page not found' }
      }

      return {
        success: true,
        url: page.url(),
        title: await page.title()
      }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // Capture screenshot
  ipcMain.handle('playwright:screenshot', async (event, tabId: string) => {
    try {
      const page = pages.get(tabId)
      if (!page) {
        return { success: false, error: 'Page not found' }
      }

      console.log('[Playwright] Capturing screenshot...')

      // Wait for page to be stable
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {
        console.log('[Playwright] Network not idle, continuing anyway')
      })

      // Capture screenshot as JPEG with compression
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 60,
        fullPage: false // Only visible viewport
      })

      const base64 = screenshot.toString('base64')
      const dataUrl = `data:image/jpeg;base64,${base64}`

      console.log(`[Playwright] Screenshot captured: ${Math.round(base64.length / 1024)} KB`)

      return {
        success: true,
        dataUrl,
        size: base64.length
      }
    } catch (error: any) {
      console.error('[Playwright] Screenshot error:', error)
      return { success: false, error: error.message }
    }
  })

  // Execute JavaScript
  ipcMain.handle('playwright:execute', async (event, tabId: string, script: string) => {
    try {
      const page = pages.get(tabId)
      if (!page) {
        return { success: false, error: 'Page not found' }
      }

      const result = await page.evaluate(script)
      return { success: true, result }
    } catch (error: any) {
      console.error('[Playwright] Execute error:', error)
      return { success: false, error: error.message }
    }
  })

  // Get page content
  ipcMain.handle('playwright:getContent', async (event, tabId: string) => {
    try {
      const page = pages.get(tabId)
      if (!page) {
        return { success: false, error: 'Page not found' }
      }

      const html = await page.content()
      const text = await page.evaluate(() => document.body.innerText)

      return {
        success: true,
        html,
        text,
        url: page.url(),
        title: await page.title()
      }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // Close page
  ipcMain.handle('playwright:closePage', async (event, tabId: string) => {
    try {
      const page = pages.get(tabId)
      if (page) {
        await page.close()
        pages.delete(tabId)
      }
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // Click element
  ipcMain.handle('playwright:click', async (event, tabId: string, selector: string) => {
    try {
      const page = pages.get(tabId)
      if (!page) {
        return { success: false, error: 'Page not found' }
      }

      await page.click(selector, { timeout: 5000 })
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // Type text
  ipcMain.handle('playwright:type', async (event, tabId: string, selector: string, text: string) => {
    try {
      const page = pages.get(tabId)
      if (!page) {
        return { success: false, error: 'Page not found' }
      }

      await page.fill(selector, text, { timeout: 5000 })
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // Wait for selector
  ipcMain.handle('playwright:waitForSelector', async (event, tabId: string, selector: string, timeout: number = 5000) => {
    try {
      const page = pages.get(tabId)
      if (!page) {
        return { success: false, error: 'Page not found' }
      }

      await page.waitForSelector(selector, { timeout })
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  console.log('[Playwright] IPC handlers registered')
}

/**
 * Cleanup on app quit
 */
export async function cleanupBrowser() {
  try {
    if (browser) {
      await browser.close()
      browser = null
      context = null
      pages.clear()
      console.log('[Playwright] Browser closed')
    }
  } catch (error) {
    console.error('[Playwright] Cleanup error:', error)
  }
}

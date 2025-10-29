import { useState, useEffect, useRef } from 'react'
import TabBar from './TabBar'
import AddressBar from './AddressBar'
import HomePage from './HomePage-Enhanced'
import ScrapingPermissionDialog from '../Dialogs/ScrapingPermissionDialog'
import ScrapingProgressDialog from '../Dialogs/ScrapingProgressDialog'
import { detectOJWithAI, getPageNavigation } from '../../services/universal-oj-detector'
import { UniversalScraper, ScrapingProgress } from '../../services/universal-scraper'

interface Tab {
  id: string
  title: string
  url: string
  favicon?: string
}

interface DetectedOJ {
  platformName: string
  username: string
  features: any
}

export default function BrowserViewPlaywright() {
  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: '1',
      title: 'Meow 主页',
      url: 'meow://home',
    }
  ])
  const [activeTabId, setActiveTabId] = useState('1')
  const [currentUrl, setCurrentUrl] = useState('meow://home')

  // OJ detection and scraping states
  const [detectedOJ, setDetectedOJ] = useState<DetectedOJ | null>(null)
  const [showPermissionDialog, setShowPermissionDialog] = useState(false)
  const [showProgressDialog, setShowProgressDialog] = useState(false)
  const [scrapingProgress, setScrapingProgress] = useState<ScrapingProgress>({
    phase: 'init',
    current: 0,
    total: 0,
    message: ''
  })

  // Track detected OJs to avoid duplicate dialogs
  const detectedOJsRef = useRef<Set<string>>(new Set())
  const checkIntervalRef = useRef<any>(null)

  const activeTab = tabs.find(t => t.id === activeTabId)

  useEffect(() => {
    // Start periodic checking when page is loaded
    startOJDetection()

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
      }
    }
  }, [currentUrl, activeTabId])

  /**
   * 定期检测当前页面是否为OJ平台
   */
  const startOJDetection = () => {
    // Clear existing interval
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current)
    }

    // Skip detection for home page
    if (currentUrl === 'meow://home') {
      return
    }

    // Initial check after a delay
    setTimeout(() => {
      checkIfOJPlatform()
    }, 3000)

    // Periodic check every 10 seconds
    checkIntervalRef.current = setInterval(() => {
      checkIfOJPlatform()
    }, 10000)
  }

  /**
   * 检查当前页面是否为OJ平台 (using Playwright via HTTP API)
   */
  const checkIfOJPlatform = async () => {
    try {
      const API_BASE = 'http://localhost:3005'

      // Get page info from backend Playwright service
      const pageInfoRes = await fetch(`${API_BASE}/api/playwright/page-info/${activeTabId}`)
      const pageInfo = await pageInfoRes.json()

      if (!pageInfo.success) {
        console.log('[BrowserView] Page not ready yet')
        return
      }

      const { url, title } = pageInfo

      // Skip if already detected this URL
      const urlKey = new URL(url).origin
      if (detectedOJsRef.current.has(urlKey)) {
        return
      }

      console.log('[BrowserView] Capturing screenshot for OJ detection...')

      // Capture screenshot using backend Playwright
      const screenshotRes = await fetch(`${API_BASE}/api/playwright/screenshot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tabId: activeTabId })
      })
      const screenshotResult = await screenshotRes.json()

      if (!screenshotResult.success) {
        console.error('[BrowserView] Screenshot failed:', screenshotResult.error)
        return
      }

      const { dataUrl } = screenshotResult
      console.log('[BrowserView] Screenshot captured:', Math.round(screenshotResult.size / 1024), 'KB')

      // Use vision model to detect
      console.log('[BrowserView] Checking if OJ platform:', url)
      const result = await detectOJWithAI(url, title, dataUrl)

      console.log('[BrowserView] Detection result:', result)

      if (result.isOJ && result.confidence > 0.6) {
        // Check if user is logged in
        if (result.isLoggedIn && result.username) {
          // Mark as detected
          detectedOJsRef.current.add(urlKey)

          // Check if we already have permission
          const hasPermission = await checkScrapingPermission(result.platformName || 'unknown')

          if (!hasPermission) {
            // Show permission dialog
            setDetectedOJ({
              platformName: result.platformName || 'Unknown OJ',
              username: result.username,
              features: result.features
            })
            setShowPermissionDialog(true)
          } else {
            console.log(`[BrowserView] Already have permission for ${result.platformName}`)
          }
        } else {
          console.log('[BrowserView] User not logged in, waiting...')
        }
      }
    } catch (error) {
      console.error('[BrowserView] OJ detection error:', error)
    }
  }

  /**
   * 检查是否已有爬取权限
   */
  const checkScrapingPermission = async (platformName: string): Promise<boolean> => {
    if (!window.electronAPI?.db) {
      return false
    }

    try {
      const result = await window.electronAPI.db.query(
        'SELECT * FROM scraping_permissions WHERE platform_id = ? AND granted = 1',
        [platformName.toLowerCase()]
      )
      return result && result.length > 0
    } catch (error) {
      console.error('Failed to check permission:', error)
      return false
    }
  }

  /**
   * 保存爬取权限
   */
  const saveScrapingPermission = async (platformName: string, granted: boolean, username?: string) => {
    if (!window.electronAPI?.db) {
      return
    }

    await window.electronAPI.db.query(
      `INSERT OR REPLACE INTO scraping_permissions (platform_id, granted, username, granted_at)
       VALUES (?, ?, ?, datetime('now'))`,
      [platformName.toLowerCase(), granted ? 1 : 0, username || '']
    )
  }

  /**
   * 用户同意授权
   */
  const handleAcceptScraping = async (username?: string) => {
    if (!detectedOJ) {
      return
    }

    try {
      // Save permission
      await saveScrapingPermission(detectedOJ.platformName, true, username || detectedOJ.username)

      // Close permission dialog
      setShowPermissionDialog(false)

      // Show progress dialog
      setShowProgressDialog(true)

      // Start scraping
      await startUniversalScraping(detectedOJ.platformName, username || detectedOJ.username)
    } catch (error: any) {
      setScrapingProgress({
        phase: 'done',
        current: 0,
        total: 0,
        message: '爬取失败',
        error: error.message
      })
    }
  }

  /**
   * 开始通用爬取 (using Playwright via HTTP API)
   */
  const startUniversalScraping = async (platformName: string, username: string) => {
    const API_BASE = 'http://localhost:3005'

    // Get page HTML
    setScrapingProgress({
      phase: 'navigation',
      current: 0,
      total: 5,
      message: '正在分析网站结构...'
    })

    const contentRes = await fetch(`${API_BASE}/api/playwright/content/${activeTabId}`)
    const contentResult = await contentRes.json()

    if (!contentResult.success) {
      throw new Error('Failed to get page content')
    }

    const { html } = contentResult
    const navigation = await getPageNavigation(html)

    console.log('[BrowserView] Navigation:', navigation)

    // Create scraper with Playwright HTTP API adapter
    const scraper = new UniversalScraper(
      {
        navigate: async (url: string) => {
          const res = await fetch(`${API_BASE}/api/playwright/navigate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tabId: activeTabId, url })
          })
          const result = await res.json()
          if (!result.success) throw new Error(result.error)
        },
        executeJavaScript: async (script: string) => {
          const res = await fetch(`${API_BASE}/api/playwright/execute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tabId: activeTabId, script })
          })
          const result = await res.json()
          if (!result.success) throw new Error(result.error)
          return result.result
        },
        getURL: async () => {
          const res = await fetch(`${API_BASE}/api/playwright/page-info/${activeTabId}`)
          const result = await res.json()
          return result.success ? result.url : ''
        },
        getTitle: async () => {
          const res = await fetch(`${API_BASE}/api/playwright/page-info/${activeTabId}`)
          const result = await res.json()
          return result.success ? result.title : ''
        },
        capturePage: async () => {
          const res = await fetch(`${API_BASE}/api/playwright/screenshot`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tabId: activeTabId })
          })
          const result = await res.json()
          if (!result.success) throw new Error(result.error)
          return result.dataUrl
        }
      },
      setScrapingProgress
    )

    // Start scraping
    const result = await scraper.scrape(platformName, username, navigation)

    console.log('[BrowserView] Scraping result:', result)

    // Save to database
    await saveScrapeData(result)

    // Call backend to analyze
    await triggerBackendAnalysis(platformName, username)

    setScrapingProgress({
      phase: 'done',
      current: 5,
      total: 5,
      message: '完成！数据已保存并开始分析。'
    })

    // Reload homepage to show new data
    setTimeout(() => {
      setShowProgressDialog(false)
    }, 2000)
  }

  /**
   * 保存爬取数据到本地数据库
   */
  const saveScrapeData = async (data: any) => {
    if (!window.electronAPI?.db) {
      return
    }

    setScrapingProgress({
      phase: 'analysis',
      current: 4,
      total: 5,
      message: '正在保存数据到本地...'
    })

    try {
      // Save submissions
      for (const submission of data.submissions) {
        await window.electronAPI.db.query(
          `INSERT OR REPLACE INTO submissions
           (id, platform, user_id, problem_id, problem_name, code, language, verdict, submitted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `${data.platform}-${submission.problemId}-${submission.submittedAt}`,
            data.platform,
            data.username,
            submission.problemId,
            submission.problemName,
            submission.code || '',
            submission.language,
            submission.verdict,
            submission.submittedAt
          ]
        )
      }

      // Save contests
      for (const contest of data.contests) {
        await window.electronAPI.db.query(
          `INSERT OR REPLACE INTO contests
           (id, platform, contest_id, title, participated_at, rank, rating)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            `${data.platform}-${contest.contestId}`,
            data.platform,
            contest.contestId,
            contest.title,
            contest.participatedAt,
            contest.rank,
            contest.rating
          ]
        )
      }

      console.log(`[BrowserView] Saved ${data.submissions.length} submissions and ${data.contests.length} contests`)
    } catch (error) {
      console.error('[BrowserView] Failed to save data:', error)
    }
  }

  /**
   * 调用后端分析
   */
  const triggerBackendAnalysis = async (platformName: string, username: string) => {
    setScrapingProgress({
      phase: 'analysis',
      current: 5,
      total: 5,
      message: '正在调用 AI 进行深度分析...'
    })

    try {
      const response = await fetch('http://localhost:3005/api/profile/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          platform: platformName,
          username,
          competition_type: 'oi'
        })
      })

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`)
      }

      const data = await response.json()
      console.log('[BrowserView] Analysis result:', data)

    } catch (error) {
      console.error('[BrowserView] Failed to trigger analysis:', error)
      // Don't fail the whole process if analysis fails
    }
  }

  const handleDeclineScraping = async () => {
    if (!detectedOJ) {
      return
    }

    await saveScrapingPermission(detectedOJ.platformName, false)
    setShowPermissionDialog(false)
  }

  const handleTabChange = (tabId: string) => {
    setActiveTabId(tabId)
    const tab = tabs.find(t => t.id === tabId)
    if (tab) {
      setCurrentUrl(tab.url)
    }
  }

  const handleAddTab = () => {
    const newTab: Tab = {
      id: Date.now().toString(),
      title: 'Meow 主页',
      url: 'meow://home',
    }
    setTabs([...tabs, newTab])
    setActiveTabId(newTab.id)
    setCurrentUrl(newTab.url)
  }

  const handleCloseTab = async (tabId: string) => {
    const newTabs = tabs.filter(t => t.id !== tabId)
    if (newTabs.length === 0) {
      return
    }

    // Close Playwright page via HTTP API
    try {
      await fetch(`http://localhost:3005/api/playwright/page/${tabId}`, {
        method: 'DELETE'
      })
    } catch (error) {
      console.error('Failed to close Playwright page:', error)
    }

    setTabs(newTabs)
    if (activeTabId === tabId) {
      setActiveTabId(newTabs[0].id)
      setCurrentUrl(newTabs[0].url)
    }
  }

  const handleNavigate = async (url: string) => {
    setCurrentUrl(url)

    if (url === 'meow://home') {
      setTabs(tabs.map(tab =>
        tab.id === activeTabId
          ? { ...tab, url, title: 'Meow 主页' }
          : tab
      ))
      return
    }

    // Navigate using Playwright via HTTP API
    try {
      const res = await fetch('http://localhost:3005/api/playwright/navigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tabId: activeTabId, url })
      })
      const result = await res.json()

      if (result.success) {
        setTabs(tabs.map(tab =>
          tab.id === activeTabId
            ? { ...tab, url: result.url, title: result.title }
            : tab
        ))
      }
    } catch (error) {
      console.error('Failed to navigate:', error)
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-800">
      {/* 标签栏 */}
      <TabBar
        tabs={tabs}
        activeTabId={activeTabId}
        onTabChange={handleTabChange}
        onTabClose={handleCloseTab}
        onAddTab={handleAddTab}
      />

      {/* 地址栏 */}
      <AddressBar
        url={currentUrl}
        onNavigate={handleNavigate}
      />

      {/* 网页视图 */}
      <div className="flex-1 bg-white">
        {currentUrl === 'meow://home' ? (
          <HomePage onNavigate={handleNavigate} />
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <div className="text-center p-8 bg-white rounded-lg shadow-lg max-w-md">
              <div className="text-6xl mb-4">🌐</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Playwright 浏览器运行中</h2>
              <p className="text-gray-600 mb-4">
                请在单独打开的 Chromium 浏览器窗口中浏览网页
              </p>
              <div className="text-sm text-gray-500 mb-4">
                <p>当前页面: {currentUrl}</p>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded p-4 text-sm text-left">
                <p className="font-semibold text-blue-800 mb-2">智能检测已启用</p>
                <ul className="list-disc list-inside text-blue-700 space-y-1">
                  <li>自动检测 OJ 平台</li>
                  <li>识别登录状态</li>
                  <li>请求数据爬取权限</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Permission Dialog */}
      {showPermissionDialog && detectedOJ && (
        <ScrapingPermissionDialog
          platform={{
            id: detectedOJ.platformName.toLowerCase(),
            name: detectedOJ.platformName,
            displayName: detectedOJ.platformName,
            baseUrl: '',
            color: '#f38e33',
            icon: '🏆'
          }}
          username={detectedOJ.username}
          onAccept={handleAcceptScraping}
          onDecline={handleDeclineScraping}
          onClose={() => setShowPermissionDialog(false)}
        />
      )}

      {/* Progress Dialog */}
      {showProgressDialog && detectedOJ && (
        <ScrapingProgressDialog
          platform={{
            id: detectedOJ.platformName.toLowerCase(),
            name: detectedOJ.platformName,
            displayName: detectedOJ.platformName,
            baseUrl: '',
            color: '#f38e33',
            icon: '🏆'
          }}
          username={detectedOJ.username}
          progress={scrapingProgress}
          onCancel={() => setShowProgressDialog(false)}
        />
      )}
    </div>
  )
}

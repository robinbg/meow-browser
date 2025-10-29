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

export default function BrowserViewUniversal() {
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
    // Start periodic checking when webview is loaded
    startOJDetection()

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
      }
    }
  }, [currentUrl])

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
   * 检查当前页面是否为OJ平台
   */
  const checkIfOJPlatform = async () => {
    try {
      const webview = document.getElementById('meow-webview') as any
      if (!webview) {
        return
      }

      // Get page info
      const url = webview.getURL()
      const title = webview.getTitle()

      // Skip if already detected this URL
      const urlKey = new URL(url).origin
      if (detectedOJsRef.current.has(urlKey)) {
        return
      }

      // 获取页面HTML内容（不使用截图，避免崩溃）
      console.log('[BrowserView] Getting page content for OJ detection...')
      let pageContent: string

      try {
        // 获取页面的部分 HTML 和文本内容
        pageContent = await webview.executeJavaScript(`
          (() => {
            // 获取页面的关键文本内容
            const bodyText = document.body.innerText.substring(0, 2000);
            // 获取页面的部分 HTML（头部）
            const headHTML = document.head.innerHTML.substring(0, 1000);
            return JSON.stringify({
              bodyText,
              headHTML,
              hasLogin: !!document.querySelector('a[href*="login"], button[class*="login"], .user-info, .username'),
              hasSubmissions: !!document.querySelector('a[href*="submit"], a[href*="status"], .submission'),
              hasProblems: !!document.querySelector('a[href*="problem"], .problem-list, .problemset')
            });
          })()
        `)

        console.log('[BrowserView] Page content extracted')
      } catch (error) {
        console.error('[BrowserView] Failed to get page content:', error)
        return
      }

      // 使用文本内容检测（不使用视觉模型）
      console.log('[BrowserView] Checking if OJ platform:', url)
      const result = await detectOJWithAI(url, title, pageContent)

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
   * 开始通用爬取
   */
  const startUniversalScraping = async (platformName: string, username: string) => {
    const webview = document.getElementById('meow-webview') as any
    if (!webview) {
      throw new Error('Webview not found')
    }

    // Get page navigation
    setScrapingProgress({
      phase: 'navigation',
      current: 0,
      total: 5,
      message: '正在分析网站结构...'
    })

    const html = await webview.executeJavaScript(`document.documentElement.outerHTML`)
    const navigation = await getPageNavigation(html)

    console.log('[BrowserView] Navigation:', navigation)

    // Create scraper
    const scraper = new UniversalScraper(webview, setScrapingProgress)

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

  const handleCloseTab = (tabId: string) => {
    const newTabs = tabs.filter(t => t.id !== tabId)
    if (newTabs.length === 0) {
      return
    }
    setTabs(newTabs)
    if (activeTabId === tabId) {
      setActiveTabId(newTabs[0].id)
      setCurrentUrl(newTabs[0].url)
    }
  }

  const handleNavigate = (url: string) => {
    setCurrentUrl(url)
    let title: string
    if (url === 'meow://home') {
      title = 'Meow 主页'
    } else {
      try {
        title = new URL(url).hostname
      } catch {
        title = url
      }
    }

    setTabs(tabs.map(tab =>
      tab.id === activeTabId
        ? { ...tab, url, title }
        : tab
    ))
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
          <webview
            id="meow-webview"
            src={currentUrl}
            className="w-full h-full"
            // @ts-ignore
            allowpopups="true"
            partition="persist:meow"
          />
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

/**
 * 混合版 BrowserView：
 * - 使用 Electron webview 在主窗口显示内容（用户可见）
 * - 后台使用 headless Playwright 进行截图和 AI 检测（不可见）
 * - 两者同步导航
 */
import { useState, useEffect, useRef } from 'react'
import TabBar from './TabBar'
import AddressBar from './AddressBar'
import HomePage from './HomePage'
import ScrapingPermissionDialog from '../Dialogs/ScrapingPermissionDialog'
import ScrapingProgressDialog from '../Dialogs/ScrapingProgressDialog'
import { detectOJWithVision } from '../../services/universal-oj-detector'
import { ScrapingProgress } from '../../services/scrapers/base-scraper'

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

const API_BASE = 'http://localhost:3005'

export default function BrowserViewHybrid() {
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

  // 当 URL 变化时，检查是否为 OJ 平台
  useEffect(() => {
    if (currentUrl.startsWith('meow://') || currentUrl === '') {
      return
    }

    // 清除之前的定时器
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current)
    }

    // 等待页面加载后进行检测
    const timer = setTimeout(() => {
      checkIfOJPlatform(currentUrl, activeTabId)
    }, 3000) // 等待 3 秒让页面加载

    return () => clearTimeout(timer)
  }, [currentUrl, activeTabId])

  const checkIfOJPlatform = async (url: string, tabId: string) => {
    const key = url

    // 避免重复检测
    if (detectedOJsRef.current.has(key)) {
      return
    }

    try {
      console.log('[BrowserView-Hybrid] Checking OJ platform:', url)

      // 1. 让后台 Playwright 导航到同样的 URL
      const navResponse = await fetch(`${API_BASE}/api/playwright/navigate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tabId, url })
      })

      if (!navResponse.ok) {
        console.error('[BrowserView-Hybrid] Failed to navigate Playwright:', await navResponse.text())
        return
      }

      // 2. 等待页面加载
      await new Promise(resolve => setTimeout(resolve, 2000))

      // 3. 获取页面信息
      const pageInfoResponse = await fetch(`${API_BASE}/api/playwright/page-info/${tabId}`)
      if (!pageInfoResponse.ok) {
        console.error('[BrowserView-Hybrid] Failed to get page info')
        return
      }

      const pageInfo = await pageInfoResponse.json()
      const { title } = pageInfo

      // 4. 截图（用于视觉模型分析）
      const screenshotResponse = await fetch(`${API_BASE}/api/playwright/screenshot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tabId })
      })

      if (!screenshotResponse.ok) {
        console.error('[BrowserView-Hybrid] Failed to take screenshot')
        return
      }

      const { dataUrl } = await screenshotResponse.json()

      // 5. 使用视觉模型检测（基于截图）
      console.log('[BrowserView-Hybrid] Running vision AI detection...')
      const result = await detectOJWithVision(url, title, dataUrl)

      console.log('[BrowserView-Hybrid] AI detection result:', result)

      if (result.isOJ) {
        // 只在用户已登录时显示权限对话框
        if (!result.isLoggedIn) {
          console.log('[BrowserView-Hybrid] OJ platform detected but user not logged in, skipping permission dialog')
          return
        }

        // 检查是否提取到了有效的用户名
        if (!result.username) {
          console.log('[BrowserView-Hybrid] User logged in but username not detected, skipping permission dialog')
          return
        }

        // 标记为已检测
        detectedOJsRef.current.add(key)

        // 显示检测到的平台信息
        setDetectedOJ({
          platformName: result.platformName || '未知OJ平台',
          username: result.username,
          features: result.features || {}
        })

        setShowPermissionDialog(true)
      }
    } catch (error) {
      console.error('[BrowserView-Hybrid] Error checking OJ platform:', error)
    }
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
    const updatedTabs = tabs.map(tab =>
      tab.id === activeTabId ? { ...tab, url, title: '加载中...' } : tab
    )
    setTabs(updatedTabs)
    setCurrentUrl(url)
  }

  const handleStartScraping = async () => {
    setShowPermissionDialog(false)
    setShowProgressDialog(true)

    // TODO: 实现抓取逻辑
    console.log('[BrowserView-Hybrid] Starting scraping...')
  }

  const handleCancelScraping = () => {
    setShowProgressDialog(false)
  }

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <TabBar
        tabs={tabs}
        activeTabId={activeTabId}
        onTabChange={handleTabChange}
        onTabClose={handleCloseTab}
        onAddTab={handleAddTab}
      />

      <AddressBar
        url={currentUrl}
        onNavigate={handleNavigate}
      />

      <div className="flex-1 relative">
        {currentUrl.startsWith('meow://') ? (
          <HomePage onNavigate={handleNavigate} />
        ) : (
          <webview
            id="meow-webview"
            src={currentUrl}
            className="w-full h-full"
            partition="persist:meow"
            allowpopups
          />
        )}
      </div>

      {/* OJ 检测权限对话框 */}
      {showPermissionDialog && detectedOJ && (
        <ScrapingPermissionDialog
          platform={{
            id: detectedOJ.platformName.toLowerCase(),
            name: detectedOJ.platformName,
            displayName: detectedOJ.platformName,
            baseUrl: currentUrl,
            color: '#3b82f6',
            icon: '🎯'
          }}
          username={detectedOJ.username}
          stats={{
            totalSubmissions: 0,
            totalContests: 0
          }}
          onAccept={handleStartScraping}
          onDecline={() => setShowPermissionDialog(false)}
          onClose={() => setShowPermissionDialog(false)}
        />
      )}

      {/* 抓取进度对话框 */}
      {showProgressDialog && detectedOJ && (
        <ScrapingProgressDialog
          platform={{
            id: detectedOJ.platformName.toLowerCase(),
            name: detectedOJ.platformName,
            displayName: detectedOJ.platformName,
            baseUrl: currentUrl,
            color: '#3b82f6',
            icon: '🎯'
          }}
          username={detectedOJ.username}
          progress={scrapingProgress}
          onCancel={handleCancelScraping}
        />
      )}
    </div>
  )
}

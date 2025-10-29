import { useState, useEffect } from 'react'
import TabBar from './TabBar'
import AddressBar from './AddressBar'
import HomePage from './HomePage'
import ScrapingPermissionDialog from '../Dialogs/ScrapingPermissionDialog'
import ScrapingProgressDialog from '../Dialogs/ScrapingProgressDialog'
import { detectOJPlatform, hasScrapingPermission, saveScrapingPermission, getScrapingStats, OJPlatform } from '../../services/oj-detector'
import { getScrapingManager } from '../../services/scraping-manager'
import { ScrapingProgress } from '../../services/scrapers/base-scraper'

interface Tab {
  id: string
  title: string
  url: string
  favicon?: string
}

export default function BrowserView() {
  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: '1',
      title: 'Meow 主页',
      url: 'meow://home',
    }
  ])
  const [activeTabId, setActiveTabId] = useState('1')
  const [currentUrl, setCurrentUrl] = useState('meow://home')

  // Scraping dialog states
  const [showPermissionDialog, setShowPermissionDialog] = useState(false)
  const [showProgressDialog, setShowProgressDialog] = useState(false)
  const [detectedPlatform, setDetectedPlatform] = useState<OJPlatform | null>(null)
  const [scrapingProgress, setScrapingProgress] = useState<ScrapingProgress>({
    phase: 'init',
    current: 0,
    total: 0,
    message: ''
  })
  const [scrapingStats, setScrapingStats] = useState<any>(null)

  const activeTab = tabs.find(t => t.id === activeTabId)

  // Track detected logins to avoid duplicate dialogs
  const [detectedLogins, setDetectedLogins] = useState<Set<string>>(new Set())

  // Set up webview event listeners when component mounts
  useEffect(() => {
    const setupWebviewListeners = () => {
      const webview = document.getElementById('meow-webview') as any

      if (!webview) {
        return
      }

      // Listen for DOM ready to inject login detection script
      webview.addEventListener('dom-ready', () => {
        const url = webview.getURL()
        console.log('[BrowserView] Webview DOM ready:', url)

        // Inject login detection script
        injectLoginDetector(webview, url)
      })

      // Listen for did-navigate to update URL and inject again
      webview.addEventListener('did-navigate', (event: any) => {
        const url = event.url
        console.log('[BrowserView] Webview navigated to:', url)

        // Inject login detection script
        setTimeout(() => {
          injectLoginDetector(webview, url)
        }, 1000) // Wait for page to render
      })

      // Listen for custom login detection events from webview
      webview.addEventListener('ipc-message', (event: any) => {
        if (event.channel === 'login-detected') {
          const loginStatus = event.args[0]
          console.log('[BrowserView] Login detected:', loginStatus)
          handleLoginDetected(loginStatus)
        }
      })
    }

    // Set up listeners after a short delay to ensure webview is mounted
    const timer = setTimeout(setupWebviewListeners, 500)

    return () => clearTimeout(timer)
  }, [])

  const injectLoginDetector = (webview: any, url: string) => {
    let platform: string | null = null
    let script: string = ''

    if (url.includes('codeforces.com')) {
      platform = 'codeforces'
      script = getCodeforcesDetectorScript()
    } else if (url.includes('luogu.com.cn')) {
      platform = 'luogu'
      script = getLuoguDetectorScript()
    } else if (url.includes('leetcode.com') || url.includes('leetcode.cn')) {
      platform = 'leetcode'
      script = getLeetCodeDetectorScript()
    }

    if (script) {
      webview.executeJavaScript(script).catch((err: any) => {
        console.error('[BrowserView] Failed to inject login detector:', err)
      })
    }
  }

  const handleLoginDetected = async (loginStatus: any) => {
    const { platform, username, isLoggedIn } = loginStatus

    if (!isLoggedIn || !username) {
      return
    }

    // Avoid showing dialog multiple times for the same login
    const key = `${platform}:${username}`
    if (detectedLogins.has(key)) {
      return
    }

    // Check if we already have permission
    const hasPermission = await hasScrapingPermission(platform)
    if (hasPermission) {
      console.log(`[BrowserView] Already have permission for ${platform}`)
      return
    }

    // Mark as detected
    setDetectedLogins(prev => new Set(prev).add(key))

    // Get the platform info
    const platformInfo = detectOJPlatform(currentUrl)
    if (!platformInfo) {
      return
    }

    // Get stats
    const stats = await getScrapingStats(platform)

    // Show permission dialog
    setDetectedPlatform(platformInfo)
    setScrapingStats({ ...stats, username })
    setShowPermissionDialog(true)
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
      // 至少保留一个标签页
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
    // 更新当前标签页的URL和标题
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


  const handleAcceptScraping = async (username?: string) => {
    if (!detectedPlatform || !username) {
      return
    }

    // Save permission
    await saveScrapingPermission(detectedPlatform.id, true, username)

    // Close permission dialog
    setShowPermissionDialog(false)

    // Show progress dialog
    setShowProgressDialog(true)

    // Start scraping
    const manager = getScrapingManager(setScrapingProgress)

    try {
      await manager.startScraping(detectedPlatform.id, username)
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

  const handleDeclineScraping = async () => {
    if (!detectedPlatform) {
      return
    }

    // Save declined permission
    await saveScrapingPermission(detectedPlatform.id, false)

    // Close dialog
    setShowPermissionDialog(false)
  }

  const handleClosePermissionDialog = () => {
    setShowPermissionDialog(false)
  }

  const handleCloseProgressDialog = () => {
    setShowProgressDialog(false)
  }

  // Helper functions to get login detection scripts
  const getCodeforcesDetectorScript = () => {
    return `
      (function() {
        console.log('[Meow] Codeforces login detector started');

        function detectLogin() {
          // Method 1: Check header for profile link
          const headerLinks = document.querySelectorAll('.header a[href^="/profile/"]');
          if (headerLinks.length > 0) {
            const profileLink = headerLinks[0];
            const href = profileLink.getAttribute('href');
            const username = href.split('/').pop();
            return { platform: 'codeforces', isLoggedIn: true, username };
          }

          // Method 2: Check top menu
          const langChooser = document.querySelector('#header .lang-chooser');
          if (langChooser && langChooser.nextElementSibling) {
            const nextDiv = langChooser.nextElementSibling;
            const profileLink = nextDiv.querySelector('a[href^="/profile/"]');
            if (profileLink) {
              const href = profileLink.getAttribute('href');
              const username = href.split('/').pop();
              return { platform: 'codeforces', isLoggedIn: true, username };
            }
          }

          return { platform: 'codeforces', isLoggedIn: false };
        }

        // Check immediately
        const initialStatus = detectLogin();
        if (initialStatus.isLoggedIn) {
          console.log('[Meow] User is logged in:', initialStatus.username);
          // Send via ipc-message
          try {
            const { ipcRenderer } = require('electron');
            ipcRenderer.sendToHost('login-detected', initialStatus);
          } catch (e) {
            console.log('[Meow] Using webview send:', e.message);
          }
        }

        // Watch for login changes (user logs in dynamically)
        let lastStatus = initialStatus.isLoggedIn;
        const checkInterval = setInterval(() => {
          const currentStatus = detectLogin();
          if (currentStatus.isLoggedIn && !lastStatus) {
            lastStatus = true;
            console.log('[Meow] User just logged in:', currentStatus.username);
            try {
              const { ipcRenderer } = require('electron');
              ipcRenderer.sendToHost('login-detected', currentStatus);
            } catch (e) {}
          }
        }, 3000);
      })();
    `
  }

  const getLuoguDetectorScript = () => {
    return `
      (function() {
        console.log('[Meow] Luogu login detector started');

        function detectLogin() {
          const userNav = document.querySelector('.user-nav .name');
          if (userNav) {
            const username = userNav.textContent.trim();
            return { platform: 'luogu', isLoggedIn: true, username };
          }
          return { platform: 'luogu', isLoggedIn: false };
        }

        const initialStatus = detectLogin();
        if (initialStatus.isLoggedIn) {
          console.log('[Meow] User is logged in:', initialStatus.username);
          try {
            const { ipcRenderer } = require('electron');
            ipcRenderer.sendToHost('login-detected', initialStatus);
          } catch (e) {}
        }

        let lastStatus = initialStatus.isLoggedIn;
        setInterval(() => {
          const currentStatus = detectLogin();
          if (currentStatus.isLoggedIn && !lastStatus) {
            lastStatus = true;
            try {
              const { ipcRenderer } = require('electron');
              ipcRenderer.sendToHost('login-detected', currentStatus);
            } catch (e) {}
          }
        }, 3000);
      })();
    `
  }

  const getLeetCodeDetectorScript = () => {
    return `
      (function() {
        console.log('[Meow] LeetCode login detector started');

        function detectLogin() {
          const userAvatar = document.querySelector('[data-cypress="NavbarProfileDropdown"]');
          if (userAvatar) {
            const profileLink = document.querySelector('a[href^="/u/"]');
            const username = profileLink ? profileLink.getAttribute('href').split('/').pop() : 'User';
            return { platform: 'leetcode', isLoggedIn: true, username };
          }
          return { platform: 'leetcode', isLoggedIn: false };
        }

        const initialStatus = detectLogin();
        if (initialStatus.isLoggedIn) {
          console.log('[Meow] User is logged in:', initialStatus.username);
          try {
            const { ipcRenderer } = require('electron');
            ipcRenderer.sendToHost('login-detected', initialStatus);
          } catch (e) {}
        }

        let lastStatus = initialStatus.isLoggedIn;
        setInterval(() => {
          const currentStatus = detectLogin();
          if (currentStatus.isLoggedIn && !lastStatus) {
            lastStatus = true;
            try {
              const { ipcRenderer } = require('electron');
              ipcRenderer.sendToHost('login-detected', currentStatus);
            } catch (e) {}
          }
        }, 3000);
      })();
    `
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
            // @ts-ignore - webview is an Electron element
            allowpopups="true"
          />
        )}
      </div>

      {/* Permission Dialog */}
      {showPermissionDialog && detectedPlatform && (
        <ScrapingPermissionDialog
          platform={detectedPlatform}
          stats={scrapingStats}
          onAccept={handleAcceptScraping}
          onDecline={handleDeclineScraping}
          onClose={handleClosePermissionDialog}
        />
      )}

      {/* Progress Dialog */}
      {showProgressDialog && detectedPlatform && (
        <ScrapingProgressDialog
          platform={detectedPlatform}
          username={scrapingStats?.username || ''}
          progress={scrapingProgress}
          onCancel={handleCloseProgressDialog}
        />
      )}
    </div>
  )
}

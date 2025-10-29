// OJ Platform Detection Service

export interface OJPlatform {
  id: string
  name: string
  displayName: string
  baseUrl: string
  color: string
  icon: string
}

export const OJ_PLATFORMS: Record<string, OJPlatform> = {
  codeforces: {
    id: 'codeforces',
    name: 'Codeforces',
    displayName: 'Codeforces',
    baseUrl: 'codeforces.com',
    color: '#1f8dd6',
    icon: '🏆'
  },
  luogu: {
    id: 'luogu',
    name: 'Luogu',
    displayName: '洛谷',
    baseUrl: 'luogu.com.cn',
    color: '#0e90d2',
    icon: '📚'
  },
  leetcode: {
    id: 'leetcode',
    name: 'LeetCode',
    displayName: 'LeetCode',
    baseUrl: 'leetcode.com',
    color: '#ffa116',
    icon: '💻'
  },
  atcoder: {
    id: 'atcoder',
    name: 'AtCoder',
    displayName: 'AtCoder',
    baseUrl: 'atcoder.jp',
    color: '#000000',
    icon: '🎯'
  },
  nowcoder: {
    id: 'nowcoder',
    name: 'NowCoder',
    displayName: '牛客',
    baseUrl: 'nowcoder.com',
    color: '#2f8f5f',
    icon: '🐮'
  }
}

export interface OJDetectionResult {
  platform: OJPlatform | null
  isLoggedIn: boolean
  username?: string
  needsPermission: boolean
}

/**
 * Detect which OJ platform the user is visiting
 */
export function detectOJPlatform(url: string): OJPlatform | null {
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname.toLowerCase()

    for (const platform of Object.values(OJ_PLATFORMS)) {
      if (hostname.includes(platform.baseUrl)) {
        return platform
      }
    }
  } catch (error) {
    console.error('Failed to parse URL:', error)
  }

  return null
}

/**
 * Check if user has granted permission to scrape this platform
 */
export async function hasScrapingPermission(platformId: string): Promise<boolean> {
  if (!window.electronAPI?.db) {
    return false
  }

  try {
    // Check from local database
    const result = await window.electronAPI.db.query(
      'SELECT * FROM scraping_permissions WHERE platform_id = ? AND granted = 1',
      [platformId]
    )
    return result && result.length > 0
  } catch (error) {
    console.error('Failed to check permission:', error)
    return false
  }
}

/**
 * Save user's scraping permission
 */
export async function saveScrapingPermission(
  platformId: string,
  granted: boolean,
  username?: string
): Promise<void> {
  if (!window.electronAPI?.db) {
    throw new Error('Database not available')
  }

  await window.electronAPI.db.query(
    `INSERT OR REPLACE INTO scraping_permissions (platform_id, granted, username, granted_at)
     VALUES (?, ?, ?, datetime('now'))`,
    [platformId, granted ? 1 : 0, username || '']
  )
}

/**
 * Get scraping statistics for a platform
 */
export async function getScrapingStats(platformId: string): Promise<{
  lastScraped?: Date
  totalSubmissions: number
  totalContests: number
}> {
  if (!window.electronAPI?.db) {
    return { totalSubmissions: 0, totalContests: 0 }
  }

  try {
    const submissions = await window.electronAPI.db.query(
      'SELECT COUNT(*) as count FROM submissions WHERE platform = ?',
      [platformId]
    )

    const contests = await window.electronAPI.db.query(
      'SELECT COUNT(*) as count FROM contests WHERE platform = ?',
      [platformId]
    )

    const lastScrape = await window.electronAPI.db.query(
      'SELECT MAX(created_at) as last_scraped FROM submissions WHERE platform = ?',
      [platformId]
    )

    return {
      lastScraped: lastScrape?.[0]?.last_scraped
        ? new Date(lastScrape[0].last_scraped)
        : undefined,
      totalSubmissions: submissions?.[0]?.count || 0,
      totalContests: contests?.[0]?.count || 0
    }
  } catch (error) {
    console.error('Failed to get scraping stats:', error)
    return { totalSubmissions: 0, totalContests: 0 }
  }
}

/**
 * Detect if user is logged in to the OJ platform
 * This will be called via IPC from the webview's injected script
 */
export interface LoginDetector {
  selector: string // CSS selector to find username element
  pattern?: RegExp // Optional regex to extract username
}

export const LOGIN_DETECTORS: Record<string, LoginDetector> = {
  codeforces: {
    selector: '.header .lang-chooser + div a[href^="/profile/"]',
    pattern: /\/profile\/(.+)/
  },
  luogu: {
    selector: '.user-nav .name',
  },
  leetcode: {
    selector: '[data-cypress="NavbarProfileDropdown"]',
  }
}

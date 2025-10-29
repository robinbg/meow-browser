/**
 * 通用OJ爬虫
 * 使用浏览器自动化和AI引导，无需为每个平台单独写爬虫
 */

import { aiClient } from './ai-client'

export interface ScrapingProgress {
  phase: 'init' | 'navigation' | 'extraction' | 'analysis' | 'done'
  message: string
  current: number
  total: number
  error?: string
}

export interface SubmissionData {
  problemId: string
  problemName: string
  code: string
  language: string
  verdict: string
  submittedAt: string
  executionTime?: number
  memory?: number
}

export interface ContestData {
  contestId: string
  title: string
  participatedAt: string
  rank?: number
  rating?: number
  problems: Array<{
    problemId: string
    problemName: string
    solved: boolean
  }>
}

export interface ScrapingResult {
  username: string
  platform: string
  submissions: SubmissionData[]
  contests: ContestData[]
  profile?: {
    rating?: number
    rank?: string
    solvedCount?: number
  }
}

/**
 * Browser adapter interface
 */
export interface BrowserAdapter {
  navigate: (url: string) => Promise<void>
  executeJavaScript: (script: string) => Promise<any>
  getURL: () => Promise<string>
  getTitle: () => Promise<string>
  capturePage: () => Promise<string> // Returns data URL
}

/**
 * 通用爬虫类
 */
export class UniversalScraper {
  private browser: BrowserAdapter
  private onProgress?: (progress: ScrapingProgress) => void

  constructor(browser: BrowserAdapter, onProgress?: (progress: ScrapingProgress) => void) {
    this.browser = browser
    this.onProgress = onProgress
  }

  /**
   * 开始爬取
   */
  async scrape(
    platformName: string,
    username: string,
    navigationLinks: {
      submissionsLink?: string
      contestsLink?: string
      profileLink?: string
    }
  ): Promise<ScrapingResult> {
    const result: ScrapingResult = {
      username,
      platform: platformName,
      submissions: [],
      contests: []
    }

    try {
      // Phase 1: 导航到提交记录页面
      if (navigationLinks.submissionsLink) {
        this.reportProgress({
          phase: 'navigation',
          message: '正在导航到提交记录页面...',
          current: 1,
          total: 5
        })

        await this.navigateToPage(navigationLinks.submissionsLink)
        await this.waitForPageLoad()

        // Phase 2: 提取提交记录
        this.reportProgress({
          phase: 'extraction',
          message: '正在提取提交记录...',
          current: 2,
          total: 5
        })

        result.submissions = await this.extractSubmissions(username)
      }

      // Phase 3: 导航到比赛页面
      if (navigationLinks.contestsLink) {
        this.reportProgress({
          phase: 'navigation',
          message: '正在导航到比赛页面...',
          current: 3,
          total: 5
        })

        await this.navigateToPage(navigationLinks.contestsLink)
        await this.waitForPageLoad()

        // Phase 4: 提取比赛记录
        this.reportProgress({
          phase: 'extraction',
          message: '正在提取比赛记录...',
          current: 4,
          total: 5
        })

        result.contests = await this.extractContests(username)
      }

      // Phase 5: 提取个人信息
      if (navigationLinks.profileLink) {
        this.reportProgress({
          phase: 'extraction',
          message: '正在提取个人信息...',
          current: 5,
          total: 5
        })

        await this.navigateToPage(navigationLinks.profileLink)
        await this.waitForPageLoad()

        result.profile = await this.extractProfile()
      }

      this.reportProgress({
        phase: 'done',
        message: '数据爬取完成！',
        current: 5,
        total: 5
      })

      return result
    } catch (error: any) {
      this.reportProgress({
        phase: 'done',
        message: '爬取失败',
        current: 0,
        total: 5,
        error: error.message
      })

      throw error
    }
  }

  /**
   * 导航到指定页面
   */
  private async navigateToPage(url: string): Promise<void> {
    // 如果是相对路径，使用当前URL的base
    if (!url.startsWith('http')) {
      const currentUrl = await this.browser.getURL()
      const baseUrl = new URL(currentUrl).origin
      url = new URL(url, baseUrl).href
    }

    await this.browser.navigate(url)
    await this.waitForPageLoad()
  }

  /**
   * 等待页面加载完成
   */
  private async waitForPageLoad(): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 2000))
  }

  /**
   * 获取当前页面的HTML
   */
  private async getPageHTML(): Promise<string> {
    return await this.browser.executeJavaScript(`document.documentElement.outerHTML`)
  }

  /**
   * 使用AI提取提交记录
   */
  private async extractSubmissions(username: string): Promise<SubmissionData[]> {
    const html = await this.getPageHTML()

    try {
      const prompt = `从这个OJ平台的提交记录页面中提取数据。

用户名: ${username}

HTML片段（前5000字符）:
${html.substring(0, 5000)}

请提取该用户的提交记录，每条记录包含：
- problemId: 题目ID
- problemName: 题目名称
- code: 代码（如果页面有显示）
- language: 编程语言
- verdict: 判题结果（如AC、WA、TLE等）
- submittedAt: 提交时间
- executionTime: 运行时间（如果有）
- memory: 内存使用（如果有）

以JSON数组格式返回，最多返回最近50条：
[
  {
    "problemId": "...",
    "problemName": "...",
    "code": "代码或null",
    "language": "...",
    "verdict": "...",
    "submittedAt": "...",
    "executionTime": 数字或null,
    "memory": 数字或null
  }
]`

      const response = await aiClient.chat([
        {
          role: 'system',
          content: '你是一个网页数据提取专家。只返回JSON数组格式，不要其他内容。'
        },
        {
          role: 'user',
          content: prompt
        }
      ])

      let cleanedResponse = response.message.trim()
      if (cleanedResponse.startsWith('```json')) {
        cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '')
      } else if (cleanedResponse.startsWith('```')) {
        cleanedResponse = cleanedResponse.replace(/```\n?/g, '')
      }

      const submissions = JSON.parse(cleanedResponse)
      console.log(`[Universal Scraper] Extracted ${submissions.length} submissions`)

      return submissions
    } catch (error) {
      console.error('[Universal Scraper] Failed to extract submissions:', error)
      return []
    }
  }

  /**
   * 使用AI提取比赛记录
   */
  private async extractContests(username: string): Promise<ContestData[]> {
    const html = await this.getPageHTML()

    try {
      const prompt = `从这个OJ平台的比赛/竞赛页面中提取数据。

用户名: ${username}

HTML片段（前5000字符）:
${html.substring(0, 5000)}

请提取该用户参加过的比赛记录：
- contestId: 比赛ID
- title: 比赛名称
- participatedAt: 参赛时间
- rank: 排名（如果有）
- rating: Rating变化（如果有）
- problems: 比赛题目列表

以JSON数组格式返回：
[
  {
    "contestId": "...",
    "title": "...",
    "participatedAt": "...",
    "rank": 数字或null,
    "rating": 数字或null,
    "problems": [
      {
        "problemId": "...",
        "problemName": "...",
        "solved": true/false
      }
    ]
  }
]`

      const response = await aiClient.chat([
        {
          role: 'system',
          content: '你是一个网页数据提取专家。只返回JSON数组格式，不要其他内容。'
        },
        {
          role: 'user',
          content: prompt
        }
      ])

      let cleanedResponse = response.message.trim()
      if (cleanedResponse.startsWith('```json')) {
        cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '')
      } else if (cleanedResponse.startsWith('```')) {
        cleanedResponse = cleanedResponse.replace(/```\n?/g, '')
      }

      const contests = JSON.parse(cleanedResponse)
      console.log(`[Universal Scraper] Extracted ${contests.length} contests`)

      return contests
    } catch (error) {
      console.error('[Universal Scraper] Failed to extract contests:', error)
      return []
    }
  }

  /**
   * 使用AI提取个人信息
   */
  private async extractProfile(): Promise<any> {
    const html = await this.getPageHTML()

    try {
      const prompt = `从这个OJ平台的个人主页中提取用户信息。

HTML片段（前3000字符）:
${html.substring(0, 3000)}

请提取：
- rating: Rating分数
- rank: 等级/段位
- solvedCount: 解题数量
- 其他有用的统计信息

以JSON格式返回：
{
  "rating": 数字或null,
  "rank": "字符串或null",
  "solvedCount": 数字或null,
  "otherStats": {}
}`

      const response = await aiClient.chat([
        {
          role: 'system',
          content: '你是一个网页数据提取专家。只返回JSON格式，不要其他内容。'
        },
        {
          role: 'user',
          content: prompt
        }
      ])

      let cleanedResponse = response.message.trim()
      if (cleanedResponse.startsWith('```json')) {
        cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '')
      } else if (cleanedResponse.startsWith('```')) {
        cleanedResponse = cleanedResponse.replace(/```\n?/g, '')
      }

      return JSON.parse(cleanedResponse)
    } catch (error) {
      console.error('[Universal Scraper] Failed to extract profile:', error)
      return null
    }
  }

  /**
   * 对于无法直接提取代码的情况，点击进入详情页获取
   */
  private async extractSubmissionCode(submissionUrl: string): Promise<string | null> {
    try {
      await this.navigateToPage(submissionUrl)
      await this.waitForPageLoad()

      const html = await this.getPageHTML()

      const prompt = `从这个提交详情页面中提取代码。

HTML片段（前8000字符）:
${html.substring(0, 8000)}

请找到并返回提交的完整代码。只返回代码文本，不要包含其他内容。`

      const response = await aiClient.chat([
        {
          role: 'system',
          content: '你是一个代码提取专家。只返回纯代码，不要任何格式包装。'
        },
        {
          role: 'user',
          content: prompt
        }
      ])

      return response.message.trim()
    } catch (error) {
      console.error('[Universal Scraper] Failed to extract submission code:', error)
      return null
    }
  }

  private reportProgress(progress: ScrapingProgress) {
    if (this.onProgress) {
      this.onProgress(progress)
    }
  }
}

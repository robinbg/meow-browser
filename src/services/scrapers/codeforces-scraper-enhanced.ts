import {
  BaseScraper,
  Submission,
  Contest,
  Problem,
  UserProfile,
  ScrapingResult
} from './base-scraper'

/**
 * Enhanced Codeforces scraper with code fetching capability
 * Uses both API and web scraping to get complete data
 */
export class CodeforcesScraperEnhanced extends BaseScraper {
  private readonly API_BASE = 'https://codeforces.com/api'
  private readonly SITE_BASE = 'https://codeforces.com'

  async scrape(): Promise<ScrapingResult> {
    const result: ScrapingResult = {
      submissions: [],
      contests: [],
      problems: [],
      errors: []
    }

    try {
      // Phase 1: Scrape profile
      this.reportProgress({
        phase: 'profile',
        current: 0,
        total: 5,
        message: `正在获取 ${this.username} 的个人信息...`
      })

      result.profile = await this.scrapeProfile()

      // Phase 2: Scrape submissions
      this.reportProgress({
        phase: 'submissions',
        current: 1,
        total: 5,
        message: '正在获取提交记录...'
      })

      result.submissions = await this.scrapeSubmissions()

      // Phase 3: Fetch code for each submission
      this.reportProgress({
        phase: 'submissions',
        current: 2,
        total: 5,
        message: '正在获取提交代码（这可能需要一些时间）...'
      })

      await this.fetchSubmissionCodes(result.submissions)

      // Phase 4: Scrape contests
      this.reportProgress({
        phase: 'contests',
        current: 3,
        total: 5,
        message: '正在获取比赛记录...'
      })

      result.contests = await this.scrapeContests()

      // Phase 5: Scrape problems
      this.reportProgress({
        phase: 'problems',
        current: 4,
        total: 5,
        message: '正在获取题目信息...'
      })

      result.problems = await this.scrapeProblems()

      this.reportProgress({
        phase: 'done',
        current: 5,
        total: 5,
        message: '数据爬取完成！'
      })

    } catch (error: any) {
      result.errors.push(error.message)
      this.reportProgress({
        phase: 'done',
        current: 0,
        total: 5,
        message: '爬取失败',
        error: error.message
      })
    }

    return result
  }

  async scrapeProfile(): Promise<UserProfile | null> {
    try {
      const response = await fetch(`${this.API_BASE}/user.info?handles=${this.username}`)
      const data = await response.json()

      if (data.status !== 'OK' || !data.result || data.result.length === 0) {
        throw new Error('用户不存在或 API 请求失败')
      }

      const user = data.result[0]

      return {
        platform: 'codeforces',
        username: user.handle,
        rating: user.rating,
        rank: user.rank,
        maxRating: user.maxRating,
        contribution: user.contribution,
        friendOfCount: user.friendOfCount,
        avatar: user.titlePhoto,
        lastUpdate: new Date()
      }
    } catch (error: any) {
      console.error('Failed to scrape Codeforces profile:', error)
      return null
    }
  }

  async scrapeSubmissions(limit: number = 500): Promise<Submission[]> {
    try {
      const response = await fetch(
        `${this.API_BASE}/user.status?handle=${this.username}&from=1&count=${limit}`
      )
      const data = await response.json()

      if (data.status !== 'OK' || !data.result) {
        throw new Error('Failed to fetch submissions')
      }

      const submissions: Submission[] = []

      for (const sub of data.result) {
        const problem = sub.problem
        const problemId = `${problem.contestId}${problem.index}`

        submissions.push({
          id: `cf-${sub.id}`,
          platform: 'codeforces',
          userId: this.username,
          problemId,
          problemName: problem.name,
          problemUrl: `${this.SITE_BASE}/problemset/problem/${problem.contestId}/${problem.index}`,
          code: '', // Will be filled in fetchSubmissionCodes
          language: sub.programmingLanguage,
          verdict: sub.verdict,
          submittedAt: new Date(sub.creationTimeSeconds * 1000),
          executionTime: sub.timeConsumedMillis,
          memory: sub.memoryConsumedBytes,
          contestId: sub.contestId?.toString()
        })
      }

      return submissions
    } catch (error: any) {
      console.error('Failed to scrape Codeforces submissions:', error)
      return []
    }
  }

  /**
   * Fetch code for all submissions
   * This requires web scraping since API doesn't provide code
   */
  async fetchSubmissionCodes(submissions: Submission[]): Promise<void> {
    const MAX_CONCURRENT = 3 // Limit concurrent requests
    const DELAY_MS = 1000 // Delay between batches

    for (let i = 0; i < submissions.length; i += MAX_CONCURRENT) {
      const batch = submissions.slice(i, i + MAX_CONCURRENT)

      await Promise.all(
        batch.map(async (submission) => {
          try {
            const submissionId = submission.id.replace('cf-', '')
            const code = await this.scrapeSubmissionCode(submissionId)
            submission.code = code || ''

            this.reportProgress({
              phase: 'submissions',
              current: 2,
              total: 5,
              message: `正在获取代码 ${i + batch.length}/${submissions.length}...`
            })
          } catch (error) {
            console.error(`Failed to fetch code for ${submission.id}:`, error)
          }
        })
      )

      // Delay between batches to avoid rate limiting
      if (i + MAX_CONCURRENT < submissions.length) {
        await new Promise(resolve => setTimeout(resolve, DELAY_MS))
      }
    }
  }

  /**
   * Scrape code for a specific submission from the website
   */
  async scrapeSubmissionCode(submissionId: string): Promise<string | null> {
    try {
      const url = `${this.SITE_BASE}/contest/${submissionId.split('/')[0]}/submission/${submissionId}`

      // Use electronAPI if available (running in Electron)
      if (typeof window !== 'undefined' && window.electronAPI?.scrapeCode) {
        return await window.electronAPI.scrapeCode({
          platform: 'codeforces',
          submissionId,
          url
        })
      }

      // Fallback: direct fetch (may not work due to CORS)
      const response = await fetch(url)
      const html = await response.text()

      // Parse HTML to extract code
      const codeMatch = html.match(/<pre[^>]*class="prettyprint[^>]*>([\s\S]*?)<\/pre>/)
      if (codeMatch) {
        // Decode HTML entities
        const code = codeMatch[1]
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")

        return code.trim()
      }

      return null
    } catch (error) {
      console.error(`Failed to scrape code for submission ${submissionId}:`, error)
      return null
    }
  }

  async scrapeContests(): Promise<Contest[]> {
    try {
      // Get all contests first
      const contestsResponse = await fetch(`${this.API_BASE}/contest.list`)
      const contestsData = await contestsResponse.json()

      if (contestsData.status !== 'OK') {
        throw new Error('Failed to fetch contests')
      }

      // Get user's rating changes (indicates participation)
      const ratingsResponse = await fetch(
        `${this.API_BASE}/user.rating?handle=${this.username}`
      )
      const ratingsData = await ratingsResponse.json()

      if (ratingsData.status !== 'OK' || !ratingsData.result) {
        return []
      }

      const contests: Contest[] = []
      const contestMap = new Map(
        contestsData.result.map((c: any) => [c.id, c])
      )

      for (const rating of ratingsData.result) {
        const contest = contestMap.get(rating.contestId)
        if (!contest) continue

        contests.push({
          id: `cf-contest-${rating.contestId}`,
          platform: 'codeforces',
          contestId: rating.contestId.toString(),
          title: rating.contestName,
          startTime: new Date(contest.startTimeSeconds * 1000),
          duration: contest.durationSeconds,
          participatedAt: new Date(rating.ratingUpdateTimeSeconds * 1000),
          rank: rating.rank,
          rating: rating.newRating,
          ratingChange: rating.newRating - rating.oldRating
        })
      }

      return contests
    } catch (error: any) {
      console.error('Failed to scrape Codeforces contests:', error)
      return []
    }
  }

  async scrapeProblems(): Promise<Problem[]> {
    try {
      // Get all problems
      const response = await fetch(`${this.API_BASE}/problemset.problems`)
      const data = await response.json()

      if (data.status !== 'OK' || !data.result) {
        throw new Error('Failed to fetch problems')
      }

      const problems: Problem[] = []
      const problemStats = new Map(
        data.result.problemStatistics?.map((s: any) => [
          `${s.contestId}${s.index}`,
          s
        ]) || []
      )

      // Get user's submissions to find solved problems
      const submissions = await this.scrapeSubmissions()
      const solvedProblems = new Set(submissions.map(s => s.problemId))

      for (const prob of data.result.problems) {
        const problemId = `${prob.contestId}${prob.index}`

        // Only include problems the user has solved
        if (!solvedProblems.has(problemId)) continue

        const stats = problemStats.get(problemId)

        problems.push({
          id: problemId,
          platform: 'codeforces',
          problemId,
          name: prob.name,
          url: `${this.SITE_BASE}/problemset/problem/${prob.contestId}/${prob.index}`,
          rating: prob.rating,
          tags: prob.tags || [],
          acceptedCount: stats?.solvedCount,
          submissionCount: stats?.solvedCount
        })
      }

      return problems
    } catch (error: any) {
      console.error('Failed to scrape Codeforces problems:', error)
      return []
    }
  }
}

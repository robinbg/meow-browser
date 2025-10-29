import {
  BaseScraper,
  Submission,
  Contest,
  Problem,
  UserProfile,
  ScrapingResult
} from './base-scraper'

/**
 * Codeforces scraper using Codeforces public API
 * API docs: https://codeforces.com/apiHelp
 */
export class CodeforcesScraper extends BaseScraper {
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
        total: 4,
        message: `正在获取 ${this.username} 的个人信息...`
      })

      result.profile = await this.scrapeProfile()

      // Phase 2: Scrape submissions
      this.reportProgress({
        phase: 'submissions',
        current: 1,
        total: 4,
        message: '正在获取提交记录...'
      })

      result.submissions = await this.scrapeSubmissions()

      // Phase 3: Scrape contests
      this.reportProgress({
        phase: 'contests',
        current: 2,
        total: 4,
        message: '正在获取比赛记录...'
      })

      result.contests = await this.scrapeContests()

      // Phase 4: Scrape problems
      this.reportProgress({
        phase: 'problems',
        current: 3,
        total: 4,
        message: '正在获取题目信息...'
      })

      result.problems = await this.scrapeProblems()

      this.reportProgress({
        phase: 'done',
        current: 4,
        total: 4,
        message: '数据爬取完成！'
      })

    } catch (error: any) {
      result.errors.push(error.message)
      this.reportProgress({
        phase: 'done',
        current: 0,
        total: 4,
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
        // Only process accepted submissions for now
        if (sub.verdict !== 'OK') continue

        const problem = sub.problem
        const problemId = `${problem.contestId}${problem.index}`

        submissions.push({
          id: `cf-${sub.id}`,
          platform: 'codeforces',
          userId: this.username,
          problemId,
          problemName: problem.name,
          problemUrl: `${this.SITE_BASE}/problemset/problem/${problem.contestId}/${problem.index}`,
          code: '', // Codeforces API doesn't provide code directly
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

  /**
   * Scrape code for a specific submission
   * This requires web scraping as the API doesn't provide code
   */
  async scrapeSubmissionCode(submissionId: string): Promise<string | null> {
    try {
      // This would need to be done through the webview
      // We'll implement this with IPC communication
      const code = await window.electronAPI?.scrapeCode?.({
        platform: 'codeforces',
        submissionId
      })

      return code || null
    } catch (error) {
      console.error('Failed to scrape submission code:', error)
      return null
    }
  }
}

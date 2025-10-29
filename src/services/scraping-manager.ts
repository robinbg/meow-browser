import { CodeforcesScraper } from './scrapers/codeforces-scraper'
import { BaseScraper, ScrapingProgress, ScrapingResult } from './scrapers/base-scraper'

export class ScrapingManager {
  private activeScraper: BaseScraper | null = null
  private onProgress?: (progress: ScrapingProgress) => void

  constructor(onProgress?: (progress: ScrapingProgress) => void) {
    this.onProgress = onProgress
  }

  /**
   * Start scraping for a platform
   */
  async startScraping(
    platform: string,
    username: string
  ): Promise<ScrapingResult> {
    // Cancel any existing scraping
    this.cancel()

    // Create appropriate scraper
    let scraper: BaseScraper

    switch (platform) {
      case 'codeforces':
        scraper = new CodeforcesScraper(username, this.onProgress)
        break
      case 'luogu':
        // TODO: Implement Luogu scraper
        throw new Error('Luogu scraper not yet implemented')
      case 'leetcode':
        // TODO: Implement LeetCode scraper
        throw new Error('LeetCode scraper not yet implemented')
      default:
        throw new Error(`Unsupported platform: ${platform}`)
    }

    this.activeScraper = scraper

    // Start scraping
    const result = await scraper.scrape()

    // Save to database
    await this.saveResults(platform, username, result)

    // Call backend to analyze
    await this.triggerAnalysis(platform, username)

    this.activeScraper = null

    return result
  }

  /**
   * Cancel ongoing scraping
   */
  cancel() {
    this.activeScraper = null
  }

  /**
   * Save scraping results to local database
   */
  private async saveResults(
    platform: string,
    username: string,
    result: ScrapingResult
  ): Promise<void> {
    if (!window.electronAPI?.db) {
      throw new Error('Database not available')
    }

    this.reportProgress({
      phase: 'analysis',
      current: 0,
      total: 1,
      message: '正在保存数据到本地数据库...'
    })

    try {
      // Save profile
      if (result.profile) {
        await window.electronAPI.db.saveProfile(result.profile)
      }

      // Save submissions
      for (const submission of result.submissions) {
        await window.electronAPI.db.saveSubmission(submission)
      }

      // Save contests
      for (const contest of result.contests) {
        await window.electronAPI.db.query(
          `INSERT OR REPLACE INTO contests
           (id, platform, contest_id, title, start_time, duration, participated_at, rank, rating, rating_change)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            contest.id,
            contest.platform,
            contest.contestId,
            contest.title,
            contest.startTime.toISOString(),
            contest.duration,
            contest.participatedAt.toISOString(),
            contest.rank,
            contest.rating,
            contest.ratingChange
          ]
        )
      }

      // Save problems
      for (const problem of result.problems) {
        await window.electronAPI.db.query(
          `INSERT OR REPLACE INTO problems
           (id, platform, problem_id, name, url, difficulty, rating, tags, accepted_count, submission_count)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            problem.id,
            problem.platform,
            problem.problemId,
            problem.name,
            problem.url,
            problem.difficulty,
            problem.rating,
            JSON.stringify(problem.tags),
            problem.acceptedCount,
            problem.submissionCount
          ]
        )
      }

      console.log(`Saved ${result.submissions.length} submissions, ${result.contests.length} contests, ${result.problems.length} problems`)
    } catch (error) {
      console.error('Failed to save scraping results:', error)
      throw error
    }
  }

  /**
   * Trigger backend AI analysis
   */
  private async triggerAnalysis(
    platform: string,
    username: string
  ): Promise<void> {
    this.reportProgress({
      phase: 'analysis',
      current: 0,
      total: 1,
      message: '正在调用 AI 进行深度分析...'
    })

    try {
      const response = await fetch('http://localhost:3005/api/profile/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          platform,
          username
        })
      })

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`)
      }

      const data = await response.json()
      console.log('Analysis result:', data)

    } catch (error) {
      console.error('Failed to trigger analysis:', error)
      // Don't throw - analysis failure shouldn't block the whole process
    }
  }

  private reportProgress(progress: ScrapingProgress) {
    if (this.onProgress) {
      this.onProgress(progress)
    }
  }
}

// Global scraping manager instance
let scrapingManagerInstance: ScrapingManager | null = null

export function getScrapingManager(
  onProgress?: (progress: ScrapingProgress) => void
): ScrapingManager {
  if (!scrapingManagerInstance) {
    scrapingManagerInstance = new ScrapingManager(onProgress)
  }
  return scrapingManagerInstance
}

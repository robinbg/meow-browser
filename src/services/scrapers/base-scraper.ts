// Base scraper interface for all OJ platforms

export interface Submission {
  id: string
  platform: string
  userId: string
  problemId: string
  problemName: string
  problemUrl: string
  code: string
  language: string
  verdict: string
  submittedAt: Date
  executionTime?: number
  memory?: number
  contestId?: string
}

export interface Contest {
  id: string
  platform: string
  contestId: string
  title: string
  startTime: Date
  duration: number
  participatedAt: Date
  rank?: number
  rating?: number
  ratingChange?: number
}

export interface Problem {
  id: string
  platform: string
  problemId: string
  name: string
  url: string
  difficulty?: string
  rating?: number
  tags: string[]
  acceptedCount?: number
  submissionCount?: number
}

export interface UserProfile {
  platform: string
  username: string
  rating?: number
  rank?: string
  maxRating?: number
  contribution?: number
  friendOfCount?: number
  avatar?: string
  lastUpdate: Date
}

export interface ScrapingProgress {
  phase: 'init' | 'profile' | 'submissions' | 'contests' | 'problems' | 'analysis' | 'done'
  current: number
  total: number
  message: string
  error?: string
}

export interface ScrapingResult {
  profile?: UserProfile
  submissions: Submission[]
  contests: Contest[]
  problems: Problem[]
  errors: string[]
}

export abstract class BaseScraper {
  protected username: string
  protected onProgress?: (progress: ScrapingProgress) => void

  constructor(username: string, onProgress?: (progress: ScrapingProgress) => void) {
    this.username = username
    this.onProgress = onProgress
  }

  protected reportProgress(progress: ScrapingProgress) {
    if (this.onProgress) {
      this.onProgress(progress)
    }
  }

  /**
   * Main scraping method to be implemented by each platform
   */
  abstract scrape(): Promise<ScrapingResult>

  /**
   * Scrape user profile
   */
  abstract scrapeProfile(): Promise<UserProfile | null>

  /**
   * Scrape submission history
   */
  abstract scrapeSubmissions(limit?: number): Promise<Submission[]>

  /**
   * Scrape contest history
   */
  abstract scrapeContests(): Promise<Contest[]>

  /**
   * Scrape problems solved
   */
  abstract scrapeProblems(): Promise<Problem[]>
}

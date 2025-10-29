/**
 * Codeforces代码捕获脚本
 * 这个脚本会被注入到Codeforces页面中，用于捕获代码提交
 */

interface SubmissionData {
  id: string
  timestamp: number
  problemId: string
  problemName: string
  problemTags: string[]
  problemRating?: number
  code: string
  language: string
  verdict?: string
  executionTime?: number
  memoryUsed?: number
}

class CodeforcesCapture {
  private userId: string | null = null

  constructor() {
    this.init()
  }

  init() {
    console.log('[Meow Browser] Codeforces Capture initialized')

    // 检测用户登录状态
    this.detectUser()

    // 监听页面变化（SPA路由）
    this.observePageChanges()

    // 如果在提交页面，监听提交
    if (this.isSubmitPage()) {
      this.monitorSubmissions()
    }

    // 如果在题目页面，提取题目信息
    if (this.isProblemPage()) {
      this.extractProblemInfo()
    }
  }

  detectUser() {
    // 从页面提取用户名
    const userElement = document.querySelector('.lang-chooser a[href*="/profile/"]')
    if (userElement) {
      const href = userElement.getAttribute('href')
      if (href) {
        this.userId = href.split('/profile/')[1]
        console.log('[Meow Browser] Detected user:', this.userId)
      }
    }
  }

  isSubmitPage(): boolean {
    return window.location.href.includes('/problemset/submit') ||
           window.location.href.includes('/contest/') && window.location.href.includes('/submit')
  }

  isProblemPage(): boolean {
    return /\/problemset\/problem\/\d+\/[A-Z]\d*/.test(window.location.href) ||
           /\/contest\/\d+\/problem\/[A-Z]\d*/.test(window.location.href)
  }

  observePageChanges() {
    // 监听URL变化
    let lastUrl = window.location.href
    new MutationObserver(() => {
      const currentUrl = window.location.href
      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl
        console.log('[Meow Browser] Page changed:', currentUrl)

        if (this.isSubmitPage()) {
          this.monitorSubmissions()
        } else if (this.isProblemPage()) {
          this.extractProblemInfo()
        }
      }
    }).observe(document.body, { childList: true, subtree: true })
  }

  monitorSubmissions() {
    console.log('[Meow Browser] Monitoring submissions')

    // 查找提交表单
    const form = document.querySelector('form[action*="submit"]') as HTMLFormElement
    if (!form) {
      console.log('[Meow Browser] Submit form not found')
      return
    }

    // 拦截表单提交
    form.addEventListener('submit', async (e) => {
      console.log('[Meow Browser] Form submitted')

      try {
        const code = this.extractCode()
        const language = this.extractLanguage()
        const problemInfo = this.extractProblemInfo()

        if (!code || !language) {
          console.log('[Meow Browser] Failed to extract code or language')
          return
        }

        const submissionData: SubmissionData = {
          id: `cf_${Date.now()}`,
          timestamp: Date.now(),
          problemId: problemInfo.id,
          problemName: problemInfo.name,
          problemTags: problemInfo.tags,
          problemRating: problemInfo.rating,
          code,
          language,
          verdict: 'PENDING'
        }

        // 发送到Electron主进程
        this.saveSubmission(submissionData)

        // 追踪判题结果
        setTimeout(() => {
          this.trackVerdict(submissionData.id)
        }, 3000)

      } catch (error) {
        console.error('[Meow Browser] Error capturing submission:', error)
      }
    })
  }

  extractCode(): string | null {
    // 尝试从CodeMirror提取
    const codeMirror = document.querySelector('.CodeMirror') as any
    if (codeMirror && codeMirror.CodeMirror) {
      return codeMirror.CodeMirror.getValue()
    }

    // 回退到textarea
    const textarea = document.querySelector('textarea[name="source"], textarea[name="sourceCode"]') as HTMLTextAreaElement
    if (textarea) {
      return textarea.value
    }

    // 尝试从提交记录页面提取（查看之前的提交）
    const codeBlock = document.querySelector('pre.prettyprint')
    if (codeBlock) {
      return codeBlock.textContent || null
    }

    return null
  }

  extractLanguage(): string | null {
    const select = document.querySelector('select[name="programTypeId"]') as HTMLSelectElement
    if (select) {
      const option = select.options[select.selectedIndex]
      return option ? option.text : null
    }
    return null
  }

  extractProblemInfo(): { id: string; name: string; tags: string[]; rating?: number } {
    const defaultInfo = { id: '', name: '', tags: [] }

    // 从URL提取题目ID
    const urlMatch = window.location.href.match(/problem\/(\d+)\/([A-Z]\d*)/) ||
                     window.location.href.match(/contest\/(\d+)\/problem\/([A-Z]\d*)/)

    if (!urlMatch) return defaultInfo

    const contestId = urlMatch[1]
    const index = urlMatch[2]
    const problemId = `${contestId}${index}`

    // 提取题目名称
    const titleElement = document.querySelector('.problem-statement .title')
    const name = titleElement ? titleElement.textContent?.trim().replace(/^[A-Z]\d*\.\s*/, '') || '' : ''

    // 提取标签
    const tags: string[] = []
    const tagElements = document.querySelectorAll('.tag-box')
    tagElements.forEach(el => {
      const tag = el.textContent?.trim()
      if (tag) tags.push(tag)
    })

    // 提取难度
    let rating: number | undefined
    const ratingElement = document.querySelector('.tag-box[title*="Difficulty"]')
    if (ratingElement) {
      const ratingText = ratingElement.textContent?.match(/\d+/)
      if (ratingText) {
        rating = parseInt(ratingText[0])
      }
    }

    return { id: problemId, name, tags, rating }
  }

  saveSubmission(data: SubmissionData) {
    // 通过postMessage发送给Electron
    window.postMessage({
      type: 'MEOW_SUBMISSION_CAPTURED',
      data
    }, '*')
  }

  async trackVerdict(submissionId: string) {
    console.log('[Meow Browser] Tracking verdict for:', submissionId)

    // 轮询提交状态页面
    const maxAttempts = 30
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(resolve => setTimeout(resolve, 2000))

      try {
        // 查找最新提交的verdict
        const row = document.querySelector('.status-frame-datatable tr:first-child')
        if (!row) continue

        const verdictCell = row.querySelector('.verdict-accepted, .verdict-rejected')
        if (!verdictCell) continue

        const verdict = verdictCell.textContent?.trim()
        if (verdict && verdict !== 'In queue' && verdict !== 'Running') {
          console.log('[Meow Browser] Verdict:', verdict)

          // 提取运行时间和内存
          const timeCell = row.querySelector('td:nth-child(6)')
          const memoryCell = row.querySelector('td:nth-child(7)')

          window.postMessage({
            type: 'MEOW_VERDICT_UPDATED',
            data: {
              submissionId,
              verdict,
              executionTime: timeCell ? parseInt(timeCell.textContent || '0') : undefined,
              memoryUsed: memoryCell ? parseInt(memoryCell.textContent || '0') : undefined
            }
          }, '*')

          break
        }
      } catch (error) {
        console.error('[Meow Browser] Error tracking verdict:', error)
      }
    }
  }
}

// 初始化捕获器
if (typeof window !== 'undefined') {
  const capture = new CodeforcesCapture()
}

export {}

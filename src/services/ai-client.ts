/**
 * AI 服务客户端
 * 连接到后端 API 服务器（由开发者提供）
 */

import { config } from '../config'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
}

interface ChatResponse {
  message: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  remaining?: number  // 今日剩余次数
}

interface ErrorResponse {
  error: string
  code?: string
  remaining?: number
}

class AIClient {
  private baseURL: string
  private timeout: number

  constructor() {
    this.baseURL = config.api.baseURL
    this.timeout = config.api.timeout
  }

  /**
   * 发送聊天消息
   */
  async chat(messages: Message[]): Promise<ChatResponse> {
    try {
      const response = await fetch(`${this.baseURL}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Meow-Version': config.app.version
        },
        body: JSON.stringify({ messages }),
        signal: AbortSignal.timeout(this.timeout)
      })

      if (!response.ok) {
        const error: ErrorResponse = await response.json()

        if (response.status === 429) {
          throw new Error(`今日免费额度已用完 (${error.remaining || 0}/${config.limits.aiRequestsPerDay})。升级到专业版获取无限次数。`)
        }

        throw new Error(error.error || '请求失败')
      }

      return await response.json()
    } catch (error: any) {
      // 网络错误或超时
      if (error.name === 'AbortError' || error.name === 'TimeoutError') {
        throw new Error('请求超时，请检查网络连接')
      }

      // 服务器不可用
      if (error.message.includes('Failed to fetch')) {
        throw new Error('无法连接到服务器。请检查：\n1. 后端服务是否启动 (npm start)\n2. 网络连接是否正常')
      }

      throw error
    }
  }

  /**
   * 苏格拉底式提问（专门用于辅导）
   */
  async askSocratic(
    problemInfo: {
      id: string
      name: string
      tags: string[]
      rating?: number
    },
    userQuestion: string,
    conversationHistory: Message[]
  ): Promise<string> {
    const systemPrompt = `你是一位经验丰富的竞赛编程教练。你的任务是通过提问引导学生思考，而不是直接给出答案。

当前题目：${problemInfo.name}
标签：${problemInfo.tags.join(', ')}
难度：${problemInfo.rating || '未知'}

引导原则：
1. 永远不要直接给出完整代码或算法名称
2. 通过问题帮助学生发现解题思路
3. 如果学生卡在某个点，提供更具体的提示
4. 鼓励学生画图、列举小样例
5. 引导学生分析时间复杂度`

    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: userQuestion }
    ]

    const response = await this.chat(messages)
    return response.message
  }

  /**
   * 代码审查
   */
  async reviewCode(code: string, language: string): Promise<string> {
    const messages: Message[] = [
      {
        role: 'system',
        content: '你是一位代码审查专家。请分析代码，但不要直接指出错误，而是通过提问引导学生自己发现问题。'
      },
      {
        role: 'user',
        content: `请审查这段 ${language} 代码：\n\`\`\`${language}\n${code}\n\`\`\``
      }
    ]

    const response = await this.chat(messages)
    return response.message
  }

  /**
   * 检查服务器状态
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000)
      })
      return response.ok
    } catch {
      return false
    }
  }

  /**
   * 获取今日剩余次数
   */
  async getRemainingQuota(): Promise<number> {
    try {
      const response = await fetch(`${this.baseURL}/api/ai/quota`, {
        method: 'GET',
        headers: {
          'X-Meow-Version': config.app.version
        }
      })

      if (response.ok) {
        const data = await response.json()
        return data.remaining || 0
      }

      return config.limits.aiRequestsPerDay
    } catch {
      return config.limits.aiRequestsPerDay
    }
  }

  /**
   * 使用视觉模型分析图片
   */
  async analyzeImage(imageBase64: string, prompt: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseURL}/api/ai/vision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Meow-Version': config.app.version
        },
        body: JSON.stringify({ imageBase64, prompt }),
        signal: AbortSignal.timeout(this.timeout)
      })

      if (!response.ok) {
        const error: ErrorResponse = await response.json()
        throw new Error(error.error || '视觉分析失败')
      }

      const data = await response.json()
      return data.message
    } catch (error: any) {
      if (error.name === 'AbortError' || error.name === 'TimeoutError') {
        throw new Error('请求超时，请检查网络连接')
      }

      if (error.message.includes('Failed to fetch')) {
        throw new Error('无法连接到服务器。请检查后端服务是否启动')
      }

      throw error
    }
  }

  /**
   * 使用视觉模型进行多模态对话
   * 支持文本 + 图片的组合
   */
  async vision(messages: any[]): Promise<string> {
    try {
      const response = await fetch(`${this.baseURL}/api/ai/vision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Meow-Version': config.app.version
        },
        body: JSON.stringify({ messages }),
        signal: AbortSignal.timeout(this.timeout)
      })

      if (!response.ok) {
        const error: ErrorResponse = await response.json()
        throw new Error(error.error || '视觉分析失败')
      }

      const data = await response.json()
      return data.message
    } catch (error: any) {
      if (error.name === 'AbortError' || error.name === 'TimeoutError') {
        throw new Error('请求超时，请检查网络连接')
      }

      if (error.message.includes('Failed to fetch')) {
        throw new Error('无法连接到服务器。请检查后端服务是否启动')
      }

      throw error
    }
  }
}

// 导出单例
export const aiClient = new AIClient()

// 导出类型
export type { Message, ChatResponse }

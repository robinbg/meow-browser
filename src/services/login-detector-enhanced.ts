// Enhanced Login Detection with AI fallback
import { aiClient } from './ai-client'
import { getLoginDetectionScript } from './login-detector'

export interface LoginStatus {
  platform: string
  isLoggedIn: boolean
  username?: string
  avatar?: string
  detectedBy?: 'dom' | 'ai' // How login was detected
}

/**
 * Use AI to detect login status from page HTML
 * This is a fallback when DOM detection fails
 */
export async function detectLoginWithAI(
  platform: string,
  pageHTML: string
): Promise<LoginStatus> {
  try {
    const prompt = `分析这个${platform}网页的HTML片段，判断用户是否已登录，如果登录请提取用户名。

HTML片段（前2000字符）:
${pageHTML.substring(0, 2000)}

请以JSON格式回答：
{
  "isLoggedIn": true/false,
  "username": "用户名或null",
  "confidence": 0-1的置信度
}`

    const response = await aiClient.chat([
      {
        role: 'system',
        content: '你是一个网页分析专家，擅长从HTML中判断用户登录状态和提取用户信息。只返回JSON，不要其他内容。'
      },
      {
        role: 'user',
        content: prompt
      }
    ])

    // Clean response - remove markdown code blocks if present
    let cleanedResponse = response.message.trim()
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/```\n?/g, '')
    }

    const result = JSON.parse(cleanedResponse)

    return {
      platform,
      isLoggedIn: result.isLoggedIn && result.confidence > 0.7,
      username: result.username,
      detectedBy: 'ai'
    }
  } catch (error) {
    console.error('[AI Login Detection] Failed:', error)
    return {
      platform,
      isLoggedIn: false,
      detectedBy: 'ai'
    }
  }
}

/**
 * Hybrid detection: Try DOM first, fallback to AI
 */
export async function detectLoginHybrid(
  platform: string,
  domResult: LoginStatus | null,
  pageHTML: string
): Promise<LoginStatus> {
  // If DOM detection succeeded with high confidence, use it
  if (domResult && domResult.isLoggedIn && domResult.username) {
    return { ...domResult, detectedBy: 'dom' }
  }

  // Fallback to AI detection
  console.log(`[Hybrid Detection] DOM detection failed for ${platform}, trying AI...`)
  return await detectLoginWithAI(platform, pageHTML)
}

/**
 * Determine if the current page is an OJ platform based on URL and content
 */
export async function isOJPlatform(url: string, pageHTML: string): Promise<{
  isOJ: boolean
  platform?: string
  confidence: number
}> {
  try {
    // Quick URL-based detection first
    const urlLower = url.toLowerCase()
    const knownPlatforms = [
      { pattern: 'codeforces.com', platform: 'codeforces' },
      { pattern: 'luogu.com.cn', platform: 'luogu' },
      { pattern: 'leetcode.com', platform: 'leetcode' },
      { pattern: 'leetcode.cn', platform: 'leetcode' },
      { pattern: 'atcoder.jp', platform: 'atcoder' },
      { pattern: 'nowcoder.com', platform: 'nowcoder' }
    ]

    for (const { pattern, platform } of knownPlatforms) {
      if (urlLower.includes(pattern)) {
        return { isOJ: true, platform, confidence: 1.0 }
      }
    }

    // Use AI to detect if it's an OJ platform
    const response = await aiClient.chat([
      {
        role: 'system',
        content: '你是一个网站分析专家。判断网站是否是算法竞赛/在线评测(OJ)平台。'
      },
      {
        role: 'user',
        content: `URL: ${url}

HTML片段:
${pageHTML.substring(0, 1500)}

这是算法竞赛/在线评测平台吗？如果是，请识别是哪个平台。

以JSON格式回答：
{
  "isOJ": true/false,
  "platform": "平台名称或null",
  "confidence": 0-1的置信度,
  "reason": "判断理由"
}`
      }
    ])

    let cleanedResponse = response.message.trim()
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/```\n?/g, '')
    }

    const result = JSON.parse(cleanedResponse)

    return {
      isOJ: result.isOJ && result.confidence > 0.7,
      platform: result.platform,
      confidence: result.confidence
    }
  } catch (error) {
    console.error('[OJ Platform Detection] Failed:', error)
    return { isOJ: false, confidence: 0 }
  }
}

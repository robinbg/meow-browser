/**
 * 通用OJ平台检测器
 * 使用AI判断页面是否为OJ平台，无需为每个平台单独写规则
 */

import { aiClient } from './ai-client'

export interface OJDetectionResult {
  isOJ: boolean
  platformName: string | null
  confidence: number
  isLoggedIn: boolean
  username?: string
  features?: {
    hasSubmissions: boolean
    hasContests: boolean
    hasProblems: boolean
    hasProfile: boolean
  }
}

/**
 * 使用视觉模型检测当前页面是否为OJ平台（基于截图）
 */
export async function detectOJWithVision(
  url: string,
  pageTitle: string,
  screenshotDataUrl: string
): Promise<OJDetectionResult> {
  try {
    const prompt = `请分析这个网页截图，判断这是否是算法竞赛/在线评测(OJ)平台。

URL: ${url}
页面标题: ${pageTitle}

OJ平台的典型视觉特征：
1. 页面顶部有导航栏，通常包含：Problems/题目、Contests/比赛、Submissions/提交、Standings/排名等菜单
2. 有用户登录区域，显示用户名、头像、Rating等信息
3. 主要内容区域显示：
   - 题目列表（Problem List）
   - 比赛列表（Contest List）
   - 提交记录（Submission Status）
   - 用户统计信息（解题数、Rating等）
4. 页面设计通常是表格式布局，有明确的数据展示
5. 常见OJ平台：Codeforces、洛谷(Luogu)、LeetCode、AtCoder、牛客网、POJ、HDU等

**重要：关于登录状态的判断**
isLoggedIn 的判断必须非常严格！只有同时满足以下所有条件时才能返回 true：
1. 在页面的**导航栏右上角**或**用户信息区域**能看到用户名或头像
2. 该用户名**不是在登录表单、输入框或登录页面中**
3. 用户名通常伴随着"退出"、"Logout"、"Sign Out"按钮或下拉菜单
4. 可能还会显示 Rating、头像、个人主页链接等

以下情况必须返回 isLoggedIn: false：
- 看到"登录"、"注册"、"Sign In"、"Register"、"Enter"等按钮 → false
- 看到登录表单（用户名输入框、密码输入框） → false（即使用户名框已填写）
- 页面是登录页面 → false
- 只在页面内容区域看到用户名，但导航栏是"登录/注册"按钮 → false
- 不确定是否登录 → false（宁可保守，避免误判）

只有这种情况才返回 true：
- 导航栏右上角显示用户名/头像，且没有"登录"按钮 → true

请仔细观察截图中的：
- 导航菜单项的名称
- **导航栏右上角**是"登录/注册按钮"还是"用户名+头像"？（这是关键！）
- 页面主体是"登录表单"还是"已登录后的内容"？
- 页面主要内容是否与算法题目/竞赛相关
- 整体布局是否符合OJ平台特征

请以JSON格式回答（只返回JSON，不要任何其他文本）：
{
  "isOJ": true或false,
  "platformName": "平台名称（如Codeforces、洛谷等）或null",
  "confidence": 0到1之间的置信度数字,
  "isLoggedIn": true或false（仅当导航栏右上角显示用户名且无登录按钮时才为true，宁可保守返回false）,
  "username": "从导航栏提取到的用户名，如果没有则填null",
  "features": {
    "hasSubmissions": true或false,
    "hasContests": true或false,
    "hasProblems": true或false,
    "hasProfile": true或false
  },
  "reason": "判断理由"
}`

    console.log('[Universal OJ Detector] Analyzing screenshot with vision model...')

    // 使用视觉模型分析截图
    const response = await aiClient.vision([
      {
        role: 'system',
        content: '你是一个网站分析专家，擅长识别算法竞赛和在线评测平台。只返回JSON格式，不要其他内容。'
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: screenshotDataUrl } }
        ]
      }
    ])

    if (!response) {
      throw new Error('Vision API returned empty response')
    }

    // 清理响应
    let cleanedResponse = response.trim()
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/```\n?/g, '')
    }

    cleanedResponse = cleanedResponse.trim()

    console.log('[Universal OJ Detector] Vision response:', cleanedResponse)

    const result = JSON.parse(cleanedResponse)

    return {
      isOJ: result.isOJ || false,
      platformName: result.platformName || null,
      confidence: result.confidence || 0,
      isLoggedIn: result.isLoggedIn || false,
      username: result.username || undefined,
      features: result.features || {
        hasSubmissions: false,
        hasContests: false,
        hasProblems: false,
        hasProfile: false
      }
    }
  } catch (error) {
    console.error('[Universal OJ Detector] Failed:', error)
    return {
      isOJ: false,
      platformName: null,
      confidence: 0,
      isLoggedIn: false
    }
  }
}

/**
 * 使用AI检测当前页面是否为OJ平台（基于页面内容）
 */
export async function detectOJWithAI(
  url: string,
  pageTitle: string,
  pageContentJSON: string
): Promise<OJDetectionResult> {
  try {
    const pageData = JSON.parse(pageContentJSON)

    const prompt = `请分析以下网页信息，判断这是否是算法竞赛/在线评测(OJ)平台。

URL: ${url}
页面标题: ${pageTitle}
页面内容摘要: ${pageData.bodyText}
页面特征:
- 有登录相关元素: ${pageData.hasLogin}
- 有提交记录元素: ${pageData.hasSubmissions}
- 有题目列表元素: ${pageData.hasProblems}

OJ平台的典型特征：
1. 有题目列表、题库、Problems等页面
2. 有提交记录、Submissions、Status等功能
3. 有比赛/竞赛/Contest功能
4. 有用户排名、Rating系统、Leaderboard
5. 有用户个人主页，显示已解决题目数、排名等
6. 常见的OJ平台：Codeforces, 洛谷(Luogu), LeetCode, AtCoder, 牛客, POJ, HDU等

请分析页面内容，重点关注：
- 是否有登录用户的用户名显示
- 是否有"Problems"、"Contests"、"Submissions"、"Standings"等导航
- 是否显示Rating、解题数等竞赛编程相关信息
- 网站的整体特征是否符合OJ平台

请以JSON格式回答（只返回JSON，不要任何其他文本）：
{
  "isOJ": true或false,
  "platformName": "平台名称（如Codeforces、洛谷等）或null",
  "confidence": 0到1之间的置信度数字,
  "isLoggedIn": true或false,
  "username": "提取到的用户名，如果没有则填null",
  "features": {
    "hasSubmissions": true或false,
    "hasContests": true或false,
    "hasProblems": true或false,
    "hasProfile": true或false
  },
  "reason": "判断理由"
}`

    console.log('[Universal OJ Detector] Analyzing page content with AI...')

    const response = await aiClient.chat([
      {
        role: 'system',
        content: '你是一个网站分析专家，擅长识别算法竞赛和在线评测平台。只返回JSON格式，不要其他内容。'
      },
      {
        role: 'user',
        content: prompt
      }
    ])

    // 清理响应
    let cleanedResponse = response.message.trim()
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/```\n?/g, '')
    }

    // 移除可能的前后空白和换行
    cleanedResponse = cleanedResponse.trim()

    console.log('[Universal OJ Detector] Vision response:', cleanedResponse)

    const result = JSON.parse(cleanedResponse)

    console.log('[Universal OJ Detector] Parsed result:', result)

    return {
      isOJ: result.isOJ && result.confidence > 0.6, // 降低阈值到0.6，视觉识别更可靠
      platformName: result.platformName,
      confidence: result.confidence,
      isLoggedIn: result.isLoggedIn || false,
      username: result.username,
      features: result.features || {
        hasSubmissions: false,
        hasContests: false,
        hasProblems: false,
        hasProfile: false
      }
    }
  } catch (error) {
    console.error('[Universal OJ Detector] Failed:', error)
    return {
      isOJ: false,
      platformName: null,
      confidence: 0,
      isLoggedIn: false
    }
  }
}

/**
 * 获取页面的导航结构，用于AI引导的爬取
 */
export async function getPageNavigation(pageHTML: string): Promise<{
  submissionsLink?: string
  contestsLink?: string
  profileLink?: string
  problemsLink?: string
}> {
  try {
    const htmlSample = pageHTML.substring(0, 4000)

    const prompt = `分析这个OJ平台的导航结构，找出以下页面的链接：

HTML片段:
${htmlSample}

请提取以下链接（如果存在）：
1. 提交记录页面 (Submissions/提交/Status)
2. 比赛列表页面 (Contests/比赛/竞赛)
3. 个人主页/Profile
4. 题目列表 (Problems/题库)

以JSON格式回答：
{
  "submissionsLink": "相对或绝对URL或null",
  "contestsLink": "相对或绝对URL或null",
  "profileLink": "相对或绝对URL或null",
  "problemsLink": "相对或绝对URL或null"
}`

    const response = await aiClient.chat([
      {
        role: 'system',
        content: '你是一个网页结构分析专家。只返回JSON格式。'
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

    const result = JSON.parse(cleanedResponse)
    return result
  } catch (error) {
    console.error('[Page Navigation] Failed:', error)
    return {}
  }
}

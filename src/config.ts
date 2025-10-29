/**
 * Meow Browser 配置文件
 */

export const config = {
  // API 服务器配置
  api: {
    // 使用本地后端服务器
    baseURL: 'http://localhost:3005',
    timeout: 30000,
    retryCount: 3
  },

  // 功能开关
  features: {
    aiTutor: true,          // AI 辅导功能
    codeCapture: true,      // 代码自动捕获
    profileAnalysis: true,  // 用户画像分析
    contestReview: true,    // 比赛复盘
    offline: false          // 离线模式（未来）
  },

  // 免费用户限制
  limits: {
    aiRequestsPerDay: 10,   // 每天 AI 请求次数
    showUpgradePrompt: true // 显示升级提示
  },

  // 应用信息
  app: {
    version: '0.1.0',
    name: 'Meow Browser',
    userAgent: 'MeowBrowser/0.1.0'
  }
}

// 导出类型
export type Config = typeof config

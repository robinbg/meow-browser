import { useState } from 'react'
import { OJPlatform } from '../../services/oj-detector'

interface ScrapingPermissionDialogProps {
  platform: OJPlatform
  username?: string
  stats?: {
    lastScraped?: Date
    totalSubmissions: number
    totalContests: number
  }
  onAccept: (username?: string) => void
  onDecline: () => void
  onClose: () => void
}

export default function ScrapingPermissionDialog({
  platform,
  username: detectedUsername,
  stats,
  onAccept,
  onDecline,
  onClose
}: ScrapingPermissionDialogProps) {
  const [username, setUsername] = useState(detectedUsername || '')
  const [rememberChoice, setRememberChoice] = useState(true)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden">
        {/* Header */}
        <div
          className="p-6 text-white"
          style={{ backgroundColor: platform.color }}
        >
          <div className="flex items-center gap-3">
            <div className="text-5xl">{platform.icon}</div>
            <div>
              <h2 className="text-2xl font-bold">检测到 {platform.displayName}</h2>
              <p className="text-sm opacity-90 mt-1">
                是否允许 Meow Browser 分析你的编程数据？
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* What we will collect */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="text-xl">📊</span>
              将要收集的数据
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-start gap-2 p-3 bg-orange-50 rounded-lg">
                <span className="text-green-600 font-bold">✓</span>
                <div className="text-sm">
                  <div className="font-medium text-gray-900">提交记录</div>
                  <div className="text-gray-600 text-xs">题目、代码、判题结果</div>
                </div>
              </div>
              <div className="flex items-start gap-2 p-3 bg-orange-50 rounded-lg">
                <span className="text-green-600 font-bold">✓</span>
                <div className="text-sm">
                  <div className="font-medium text-gray-900">比赛数据</div>
                  <div className="text-gray-600 text-xs">参赛记录、排名、题目</div>
                </div>
              </div>
              <div className="flex items-start gap-2 p-3 bg-orange-50 rounded-lg">
                <span className="text-green-600 font-bold">✓</span>
                <div className="text-sm">
                  <div className="font-medium text-gray-900">题目信息</div>
                  <div className="text-gray-600 text-xs">难度、标签、通过率</div>
                </div>
              </div>
              <div className="flex items-start gap-2 p-3 bg-orange-50 rounded-lg">
                <span className="text-green-600 font-bold">✓</span>
                <div className="text-sm">
                  <div className="font-medium text-gray-900">统计数据</div>
                  <div className="text-gray-600 text-xs">Rating、AC数、提交数</div>
                </div>
              </div>
            </div>
          </div>

          {/* Benefits */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="text-xl">✨</span>
              你将获得
            </h3>
            <div className="space-y-2 text-sm text-gray-700">
              <div className="flex items-center gap-2">
                <span className="text-orange-500">▸</span>
                <span><strong>AI 用户画像</strong>：深度分析你的编程能力和薄弱点</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-orange-500">▸</span>
                <span><strong>比赛复盘报告</strong>：每场比赛后自动生成详细分析</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-orange-500">▸</span>
                <span><strong>智能题目推荐</strong>：根据你的水平推荐合适的练习题</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-orange-500">▸</span>
                <span><strong>进步趋势追踪</strong>：可视化你的成长曲线</span>
              </div>
            </div>
          </div>

          {/* Privacy */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <span className="text-blue-600 text-xl">🔒</span>
              <div className="text-sm">
                <div className="font-semibold text-blue-900 mb-1">隐私承诺</div>
                <div className="text-blue-800">
                  所有数据仅存储在你的本地设备上，不会上传到任何服务器。
                  AI 分析在本地完成，你的代码完全保密。
                </div>
              </div>
            </div>
          </div>

          {/* Username input */}
          {detectedUsername ? (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600 mb-1">检测到账号</div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-gray-900">{detectedUsername}</span>
                <span className="text-green-600 text-sm">✓ 已登录</span>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {platform.displayName} 用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={`请输入你的 ${platform.displayName} 用户名`}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                用于爬取你的公开提交记录
              </p>
            </div>
          )}

          {/* Current stats */}
          {stats && stats.totalSubmissions > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="text-sm font-semibold text-green-900 mb-2">
                已收集数据统计
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-700">
                    {stats.totalSubmissions}
                  </div>
                  <div className="text-xs text-green-600">提交记录</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-700">
                    {stats.totalContests}
                  </div>
                  <div className="text-xs text-green-600">比赛记录</div>
                </div>
                <div>
                  <div className="text-xs text-green-600 mt-1">
                    上次更新<br />
                    {stats.lastScraped
                      ? new Date(stats.lastScraped).toLocaleDateString()
                      : '从未'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Remember choice */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberChoice}
              onChange={(e) => setRememberChoice(e.target.checked)}
              className="w-4 h-4 text-orange-500 border-gray-300 rounded focus:ring-orange-500"
            />
            <span className="text-sm text-gray-700">
              记住我的选择，下次访问 {platform.displayName} 时不再询问
            </span>
          </label>
        </div>

        {/* Actions */}
        <div className="bg-gray-50 px-6 py-4 flex items-center justify-between">
          <button
            onClick={onDecline}
            className="px-6 py-2 text-gray-700 hover:bg-gray-200 rounded-lg font-medium transition-colors"
          >
            暂不授权
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2 text-gray-600 hover:bg-gray-200 rounded-lg font-medium transition-colors"
            >
              取消
            </button>
            <button
              onClick={() => onAccept(username || detectedUsername)}
              disabled={!username && !detectedUsername}
              className="px-8 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              开始分析
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

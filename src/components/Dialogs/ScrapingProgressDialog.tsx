import { ScrapingProgress } from '../../services/scrapers/base-scraper'
import { OJPlatform } from '../../services/oj-detector'

interface ScrapingProgressDialogProps {
  platform: OJPlatform
  username: string
  progress: ScrapingProgress
  onCancel?: () => void
}

const PHASE_LABELS: Record<ScrapingProgress['phase'], string> = {
  init: '初始化',
  profile: '获取个人信息',
  submissions: '爬取提交记录',
  contests: '爬取比赛数据',
  problems: '获取题目信息',
  analysis: 'AI 分析中',
  done: '完成'
}

const PHASE_ICONS: Record<ScrapingProgress['phase'], string> = {
  init: '🚀',
  profile: '👤',
  submissions: '📝',
  contests: '🏆',
  problems: '📚',
  analysis: '🤖',
  done: '✅'
}

export default function ScrapingProgressDialog({
  platform,
  username,
  progress,
  onCancel
}: ScrapingProgressDialogProps) {
  const percentage = progress.total > 0
    ? Math.round((progress.current / progress.total) * 100)
    : 0

  const isDone = progress.phase === 'done' && !progress.error
  const hasError = !!progress.error

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden">
        {/* Header */}
        <div
          className="p-6 text-white"
          style={{ backgroundColor: hasError ? '#dc2626' : platform.color }}
        >
          <div className="flex items-center gap-3">
            <div className="text-5xl">
              {hasError ? '❌' : PHASE_ICONS[progress.phase]}
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold">
                {hasError ? '爬取失败' : isDone ? '爬取完成！' : '正在爬取数据'}
              </h2>
              <p className="text-sm opacity-90 mt-1">
                {platform.displayName} · {username}
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {hasError ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">😢</div>
              <div className="text-lg font-semibold text-gray-900 mb-2">
                数据爬取失败
              </div>
              <div className="text-sm text-gray-600 mb-4">
                {progress.error}
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-left">
                <div className="text-sm text-red-800">
                  <strong>可能的原因：</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>网络连接问题</li>
                    <li>用户名不存在或输入错误</li>
                    <li>OJ 平台 API 限流</li>
                    <li>未登录或权限不足</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : isDone ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🎉</div>
              <div className="text-lg font-semibold text-gray-900 mb-2">
                数据爬取成功！
              </div>
              <div className="text-sm text-gray-600 mb-6">
                已保存到本地数据库，AI 正在分析你的编程能力...
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="text-sm text-green-800">
                  <strong>接下来：</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1 text-left">
                    <li>前往「主页 → 账号管理」查看用户画像</li>
                    <li>前往「主页 → 比赛复盘」查看历史比赛分析</li>
                    <li>在做题时，侧边栏 AI 会根据你的水平提供辅导</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Progress bar */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    {PHASE_LABELS[progress.phase]}
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {percentage}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-orange-600 transition-all duration-300 ease-out rounded-full"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              {/* Current message */}
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
                <div className="flex items-start gap-3">
                  <div className="text-2xl mt-0.5 animate-pulse">
                    {PHASE_ICONS[progress.phase]}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-orange-900 mb-1">
                      {PHASE_LABELS[progress.phase]}
                    </div>
                    <div className="text-sm text-orange-800">
                      {progress.message}
                    </div>
                  </div>
                </div>
              </div>

              {/* Phase checklist */}
              <div className="space-y-2">
                {(['profile', 'submissions', 'contests', 'problems', 'analysis'] as const).map((phase, index) => {
                  const isCompleted = index < progress.current
                  const isCurrent = progress.phase === phase
                  const isPending = index >= progress.current && !isCurrent

                  return (
                    <div
                      key={phase}
                      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                        isCurrent
                          ? 'bg-orange-100 border border-orange-300'
                          : isCompleted
                          ? 'bg-green-50'
                          : 'bg-gray-50'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                          isCurrent
                            ? 'bg-orange-500 text-white animate-pulse'
                            : isCompleted
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-300 text-gray-600'
                        }`}
                      >
                        {isCompleted ? '✓' : index + 1}
                      </div>
                      <div className="flex-1">
                        <div className={`text-sm font-medium ${
                          isCurrent ? 'text-orange-900' : isCompleted ? 'text-green-900' : 'text-gray-600'
                        }`}>
                          {PHASE_LABELS[phase]}
                        </div>
                      </div>
                      {isCurrent && (
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Loading animation */}
              <div className="mt-6 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3">
          {hasError || isDone ? (
            <button
              onClick={onCancel}
              className="px-6 py-2 bg-gray-800 text-white rounded-lg font-medium hover:bg-gray-900 transition-colors"
            >
              关闭
            </button>
          ) : (
            onCancel && (
              <button
                onClick={onCancel}
                className="px-6 py-2 text-gray-700 hover:bg-gray-200 rounded-lg font-medium transition-colors"
              >
                取消
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )
}

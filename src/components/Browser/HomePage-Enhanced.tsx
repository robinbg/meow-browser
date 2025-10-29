import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts'

const COLORS = ['#f38e33', '#e15503', '#ba3f06', '#94320c', '#782b0d']

interface HomePageProps {
  onNavigate: (url: string) => void
}

interface UserProfile {
  knowledge_mastery?: {
    description: string
    mastered_topics: Array<{
      topic: string
      level: string
      confidence: string
      evidence: string
    }>
    weak_topics: Array<{
      topic: string
      level: string
      evidence: string
    }>
    estimated_level: string
    overall_score: number
  }
  common_errors?: {
    description: string
    error_types: Record<string, number>
    error_patterns: Array<{
      error_type: string
      frequency: string
      root_cause: string
    }>
  }
  recommendations?: {
    next_topics: Array<{
      topic: string
      level: string
      priority: string
      reason: string
    }>
    recommended_problems: Array<{
      knowledge_point: string
      problem_id: string
      problem_name?: string
      oj_name: string
      difficulty: string
      rating?: number
      focus_area: string
      reason: string
      url: string
    }>
  }
  learning_characteristics?: {
    description: string
    learning_style: string
  }
}

interface Contest {
  id: string
  platform: string
  contestId: string
  title: string
  participatedAt: string
  reviewed: boolean
}

export default function HomePageEnhanced({ onNavigate }: HomePageProps) {
  const [activeSection, setActiveSection] = useState<'overview' | 'profile' | 'contests' | 'settings'>('overview')
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [contests, setContests] = useState<Contest[]>([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadUserProfile()
    loadContests()
  }, [])

  const loadUserProfile = async () => {
    setLoading(true)
    try {
      // Load from local database first
      if (window.electronAPI?.db) {
        const profile = await window.electronAPI.db.query(
          'SELECT profile_data FROM user_profiles ORDER BY updated_at DESC LIMIT 1'
        )

        if (profile && profile.length > 0 && profile[0].profile_data) {
          setUserProfile(profile[0].profile_data)
        }
      }
    } catch (error) {
      console.error('Failed to load user profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadContests = async () => {
    try {
      if (window.electronAPI?.db) {
        const contestsData = await window.electronAPI.db.query(
          'SELECT * FROM contests ORDER BY participated_at DESC LIMIT 20'
        )

        if (contestsData) {
          setContests(contestsData.map((c: any) => ({
            ...c,
            reviewed: false // TODO: Check if review exists
          })))
        }
      }
    } catch (error) {
      console.error('Failed to load contests:', error)
    }
  }

  const refreshProfile = async () => {
    setRefreshing(true)
    try {
      // Call backend to regenerate profile
      const response = await fetch('http://localhost:3005/api/profile/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          competition_type: 'oi'
        })
      })

      if (response.ok) {
        await loadUserProfile()
        alert('用户画像已更新！')
      } else {
        alert('更新失败，请检查后端服务是否运行')
      }
    } catch (error) {
      console.error('Failed to refresh profile:', error)
      alert('更新失败：' + (error as Error).message)
    } finally {
      setRefreshing(false)
    }
  }

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => onNavigate('https://codeforces.com')}
          className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl text-white hover:shadow-lg transition-all"
        >
          <div className="text-4xl mb-2">🏆</div>
          <div className="text-xl font-semibold">打开 Codeforces</div>
          <div className="text-sm opacity-90 mt-1">开始刷题训练</div>
        </button>

        <button
          onClick={() => onNavigate('https://www.luogu.com.cn')}
          className="p-6 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl text-white hover:shadow-lg transition-all"
        >
          <div className="text-4xl mb-2">📚</div>
          <div className="text-xl font-semibold">打开 洛谷</div>
          <div className="text-sm opacity-90 mt-1">中文题库练习</div>
        </button>

        <button
          onClick={() => setActiveSection('contests')}
          className="p-6 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl text-white hover:shadow-lg transition-all"
        >
          <div className="text-4xl mb-2">📊</div>
          <div className="text-xl font-semibold">比赛复盘</div>
          <div className="text-sm opacity-90 mt-1">查看历史比赛</div>
        </button>
      </div>

      {/* Profile Summary */}
      {userProfile && (
        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-semibold">你的能力画像</h3>
            <button
              onClick={refreshProfile}
              disabled={refreshing}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50"
            >
              {refreshing ? '更新中...' : '刷新画像'}
            </button>
          </div>

          {userProfile.knowledge_mastery && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-3xl font-bold text-orange-600">
                    {userProfile.knowledge_mastery.estimated_level}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">当前水平</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-3xl font-bold text-green-600">
                    {userProfile.knowledge_mastery.mastered_topics?.length || 0}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">掌握知识点</div>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-3xl font-bold text-blue-600">
                    {userProfile.knowledge_mastery.overall_score || 0}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">综合评分</div>
                </div>
              </div>

              <div className="prose max-w-none">
                <p className="text-gray-700">{userProfile.knowledge_mastery.description}</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Recommendations */}
      {userProfile?.recommendations && userProfile.recommendations.recommended_problems?.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
          <h3 className="text-2xl font-semibold mb-4">为你推荐</h3>
          <div className="space-y-3">
            {userProfile.recommendations.recommended_problems.slice(0, 5).map((problem, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-semibold text-lg">{problem.problem_id}</span>
                    {problem.problem_name && (
                      <span className="text-gray-700">{problem.problem_name}</span>
                    )}
                    {problem.rating && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-sm">
                        ⭐ {problem.rating}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className={`px-2 py-1 rounded ${
                      problem.focus_area === '薄弱知识点'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {problem.focus_area}
                    </span>
                    <span className="text-gray-500">{problem.knowledge_point}</span>
                    <span className="text-gray-400">·</span>
                    <span className="text-gray-500">{problem.reason}</span>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate(problem.url)}
                  className="ml-4 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                >
                  开始练习
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  const renderProfile = () => (
    <div className="space-y-6">
      {userProfile ? (
        <>
          {/* Knowledge Mastery */}
          {userProfile.knowledge_mastery && (
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-2xl font-semibold mb-6">知识点掌握情况</h3>

              {/* Mastered Topics */}
              {userProfile.knowledge_mastery.mastered_topics && userProfile.knowledge_mastery.mastered_topics.length > 0 && (
                <div className="mb-8">
                  <h4 className="text-lg font-semibold text-green-700 mb-4">✓ 已掌握的知识点</h4>
                  <div className="space-y-3">
                    {userProfile.knowledge_mastery.mastered_topics.map((topic, idx) => (
                      <div key={idx} className="p-4 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-green-900">{topic.topic}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs px-2 py-1 bg-green-200 text-green-800 rounded">
                              {topic.level}
                            </span>
                            <span className="text-xs px-2 py-1 bg-green-300 text-green-900 rounded font-semibold">
                              {topic.confidence}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-green-700">{topic.evidence}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Weak Topics */}
              {userProfile.knowledge_mastery.weak_topics && userProfile.knowledge_mastery.weak_topics.length > 0 && (
                <div>
                  <h4 className="text-lg font-semibold text-orange-700 mb-4">⚠ 需要加强的知识点</h4>
                  <div className="space-y-3">
                    {userProfile.knowledge_mastery.weak_topics.map((topic, idx) => (
                      <div key={idx} className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-orange-900">{topic.topic}</span>
                          <span className="text-xs px-2 py-1 bg-orange-200 text-orange-800 rounded">
                            {topic.level}
                          </span>
                        </div>
                        <p className="text-sm text-orange-700">{topic.evidence}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error Patterns */}
          {userProfile.common_errors && (
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-2xl font-semibold mb-4">常见错误分析</h3>
              <p className="text-gray-700 mb-4">{userProfile.common_errors.description}</p>

              {userProfile.common_errors.error_types && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                  {Object.entries(userProfile.common_errors.error_types).map(([type, count]) => (
                    <div key={type} className="p-4 bg-red-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-red-600">{count}</div>
                      <div className="text-sm text-gray-600 mt-1">{type}</div>
                    </div>
                  ))}
                </div>
              )}

              {userProfile.common_errors.error_patterns && userProfile.common_errors.error_patterns.length > 0 && (
                <div className="space-y-3">
                  {userProfile.common_errors.error_patterns.map((pattern, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold">{pattern.error_type}</span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          pattern.frequency === 'high'
                            ? 'bg-red-200 text-red-800'
                            : pattern.frequency === 'medium'
                            ? 'bg-yellow-200 text-yellow-800'
                            : 'bg-green-200 text-green-800'
                        }`}>
                          {pattern.frequency}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{pattern.root_cause}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Learning Characteristics */}
          {userProfile.learning_characteristics && (
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-2xl font-semibold mb-4">学习特征</h3>
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="font-semibold text-blue-900 mb-2">
                  {userProfile.learning_characteristics.learning_style}
                </div>
                <p className="text-blue-800">{userProfile.learning_characteristics.description}</p>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-xl shadow-md p-12 border border-gray-100 text-center">
          <div className="text-6xl mb-4">🐱</div>
          <h3 className="text-2xl font-semibold mb-4">还没有用户画像</h3>
          <p className="text-gray-600 mb-6">
            访问 Codeforces 或洛谷并登录后，Meow Browser 会自动询问你是否授权爬取数据
          </p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => onNavigate('https://codeforces.com')}
              className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              前往 Codeforces
            </button>
            <button
              onClick={() => onNavigate('https://www.luogu.com.cn')}
              className="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
            >
              前往洛谷
            </button>
          </div>
        </div>
      )}
    </div>
  )

  const renderContests = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <h3 className="text-2xl font-semibold mb-6">比赛历史</h3>
        {contests.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-6xl mb-4">📋</div>
            <p className="text-lg">暂无比赛记录</p>
            <p className="text-sm mt-2">参加比赛后会自动记录在这里</p>
          </div>
        ) : (
          <div className="space-y-3">
            {contests.map(contest => (
              <div
                key={contest.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors"
              >
                <div>
                  <div className="font-semibold">{contest.title}</div>
                  <div className="text-sm text-gray-600">
                    {contest.platform} · {new Date(contest.participatedAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  className={`px-4 py-2 rounded-lg font-medium ${
                    contest.reviewed
                      ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      : 'bg-orange-500 text-white hover:bg-orange-600'
                  }`}
                >
                  {contest.reviewed ? '查看复盘' : '生成复盘'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  const renderSettings = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <h3 className="text-2xl font-semibold mb-6">设置</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <div className="font-semibold">AI 辅导功能</div>
              <div className="text-sm text-gray-600">在练习时提供苏格拉底式启发</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <div className="font-semibold">自动数据爬取</div>
              <div className="text-sm text-gray-600">登录OJ后自动询问授权</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
            </label>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <h3 className="text-2xl font-semibold mb-4">关于 Meow Browser</h3>
        <div className="space-y-2 text-gray-600">
          <p>版本: 0.1.0</p>
          <p>竞赛编程专用浏览器，集成 IDE、AI 辅导和智能分析</p>
        </div>
      </div>
    </div>
  )

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-4xl">🐱</div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-500 to-orange-700 bg-clip-text text-transparent">
                  喵喵 Agent
                </h1>
                <p className="text-sm text-gray-600">你的 AI 编程竞赛智能教练</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-1">
            {[
              { id: 'overview', label: '概览', icon: '🏠' },
              { id: 'profile', label: '能力画像', icon: '👤' },
              { id: 'contests', label: '比赛复盘', icon: '🏆' },
              { id: 'settings', label: '设置', icon: '⚙️' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id as any)}
                className={`px-6 py-3 font-medium transition-all border-b-2 ${
                  activeSection === tab.id
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
            <p className="mt-4 text-gray-600">加载中...</p>
          </div>
        ) : (
          <>
            {activeSection === 'overview' && renderOverview()}
            {activeSection === 'profile' && renderProfile()}
            {activeSection === 'contests' && renderContests()}
            {activeSection === 'settings' && renderSettings()}
          </>
        )}
      </div>
    </div>
  )
}

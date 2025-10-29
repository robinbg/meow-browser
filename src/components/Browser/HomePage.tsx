import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts'

const COLORS = ['#f38e33', '#e15503', '#ba3f06', '#94320c', '#782b0d']

interface HomePageProps {
  onNavigate: (url: string) => void
}

interface OJAccount {
  platform: string
  username: string
  connected: boolean
}

interface DashboardStats {
  total_submissions: number
  ac_count: number
  ac_rate: number
  language_distribution: Array<{ language: string; count: number }>
  daily_trend: Array<{ date: string; submissions: number; ac: number }>
}

interface Contest {
  id: string
  platform: string
  contestId: string
  title: string
  participatedAt: string
  reviewed: boolean
}

export default function HomePage({ onNavigate }: HomePageProps) {
  const [activeSection, setActiveSection] = useState<'overview' | 'profile' | 'contests' | 'settings'>('overview')
  const [ojAccounts, setOjAccounts] = useState<OJAccount[]>([
    { platform: 'Codeforces', username: '', connected: false },
    { platform: 'Luogu', username: '', connected: false },
    { platform: 'LeetCode', username: '', connected: false },
  ])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [contests, setContests] = useState<Contest[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    setLoading(true)
    try {
      // TODO: Load actual data from backend
      // For now, show placeholder
      setStats({
        total_submissions: 0,
        ac_count: 0,
        ac_rate: 0,
        language_distribution: [],
        daily_trend: []
      })
    } catch (error) {
      console.error('Failed to load user data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleConnectOJ = async (platform: string) => {
    const username = prompt(`请输入你的 ${platform} 用户名:`)
    if (!username) return

    try {
      // TODO: Call backend API to verify and save account
      setOjAccounts(accounts =>
        accounts.map(acc =>
          acc.platform === platform
            ? { ...acc, username, connected: true }
            : acc
        )
      )
      alert(`成功绑定 ${platform} 账号: ${username}`)
      loadUserData()
    } catch (error) {
      alert('绑定失败，请检查用户名是否正确')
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

      {/* Stats Overview */}
      {stats && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="text-sm text-gray-600 mb-2">总提交数</div>
              <div className="text-4xl font-bold text-orange-500">{stats.total_submissions}</div>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="text-sm text-gray-600 mb-2">AC 数</div>
              <div className="text-4xl font-bold text-green-600">{stats.ac_count}</div>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="text-sm text-gray-600 mb-2">AC 率</div>
              <div className="text-4xl font-bold text-blue-600">{stats.ac_rate}%</div>
            </div>
          </div>

          {stats.language_distribution.length > 0 && (
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-xl font-semibold mb-4">语言分布</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.language_distribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ language, count }) => `${language}: ${count}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="count"
                    nameKey="language"
                  >
                    {stats.language_distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </div>
  )

  const renderProfile = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <h3 className="text-2xl font-semibold mb-6">OJ 账号绑定</h3>
        <div className="space-y-4">
          {ojAccounts.map(account => (
            <div
              key={account.platform}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
                  {account.platform[0]}
                </div>
                <div>
                  <div className="font-semibold text-lg">{account.platform}</div>
                  {account.connected ? (
                    <div className="text-sm text-green-600">已绑定: {account.username}</div>
                  ) : (
                    <div className="text-sm text-gray-500">未绑定</div>
                  )}
                </div>
              </div>
              <button
                onClick={() => handleConnectOJ(account.platform)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  account.connected
                    ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    : 'bg-orange-500 text-white hover:bg-orange-600'
                }`}
              >
                {account.connected ? '重新绑定' : '绑定账号'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <h3 className="text-2xl font-semibold mb-4">用户画像</h3>
        <p className="text-gray-600 mb-4">
          绑定 OJ 账号后，AI 将分析你的提交历史，生成个性化的能力画像和学习建议。
        </p>
        <button
          className="px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!ojAccounts.some(acc => acc.connected)}
        >
          生成用户画像
        </button>
      </div>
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
              <div className="font-semibold">比赛保护模式</div>
              <div className="text-sm text-gray-600">比赛时自动禁用 AI 功能</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <div className="font-semibold">自动代码捕获</div>
              <div className="text-sm text-gray-600">自动保存你的每次提交</div>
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
              { id: 'profile', label: '账号管理', icon: '👤' },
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

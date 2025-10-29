import { useState } from 'react'
import BrowserViewHybrid from './components/Browser/BrowserView-Hybrid'
import Sidebar from './components/Sidebar'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-900">
      {/* 主浏览器区域 - 混合方案：webview显示 + headless Playwright AI检测 */}
      <div className="flex-1 flex flex-col">
        <BrowserViewHybrid />
      </div>

      {/* 侧边栏（IDE + AI辅导） */}
      {sidebarOpen && (
        <Sidebar onClose={() => setSidebarOpen(false)} />
      )}

      {/* 切换侧边栏按钮 */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="fixed right-0 top-1/2 transform -translate-y-1/2 bg-meow-600 text-white px-2 py-4 rounded-l-lg hover:bg-meow-700 transition-colors z-50"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}
    </div>
  )
}

export default App

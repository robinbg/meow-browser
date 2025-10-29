import { useState, KeyboardEvent } from 'react'

interface AddressBarProps {
  url: string
  onNavigate: (url: string) => void
}

export default function AddressBar({ url, onNavigate }: AddressBarProps) {
  const [inputUrl, setInputUrl] = useState(url)
  const [isLoading, setIsLoading] = useState(false)

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      let navigationUrl = inputUrl.trim()

      // 如果是 meow:// 协议，直接导航
      if (navigationUrl.startsWith('meow://')) {
        onNavigate(navigationUrl)
        return
      }

      // 自动添加协议
      if (!navigationUrl.startsWith('http://') && !navigationUrl.startsWith('https://')) {
        // 检查是否是搜索查询
        if (!navigationUrl.includes('.') || navigationUrl.includes(' ')) {
          // 使用搜索引擎
          navigationUrl = `https://www.google.com/search?q=${encodeURIComponent(navigationUrl)}`
        } else {
          navigationUrl = `https://${navigationUrl}`
        }
      }

      setIsLoading(true)
      onNavigate(navigationUrl)
      setTimeout(() => setIsLoading(false), 1000)
    }
  }

  const handleHomeClick = () => {
    setInputUrl('meow://home')
    onNavigate('meow://home')
  }

  return (
    <div className="flex items-center px-4 py-2 bg-gray-800 border-b border-gray-700" style={{ WebkitAppRegion: 'drag' } as any}>
      {/* 后退按钮 */}
      <button
        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors mr-2"
        style={{ WebkitAppRegion: 'no-drag' } as any}
        onClick={() => {
          const webview = document.getElementById('meow-webview') as any
          if (webview && webview.canGoBack()) {
            webview.goBack()
          }
        }}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* 前进按钮 */}
      <button
        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors mr-2"
        style={{ WebkitAppRegion: 'no-drag' } as any}
        onClick={() => {
          const webview = document.getElementById('meow-webview') as any
          if (webview && webview.canGoForward()) {
            webview.goForward()
          }
        }}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* 刷新按钮 */}
      <button
        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors mr-2"
        style={{ WebkitAppRegion: 'no-drag' } as any}
        onClick={() => {
          const webview = document.getElementById('meow-webview') as any
          if (webview) {
            webview.reload()
          }
        }}
      >
        <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>

      {/* 主页按钮 */}
      <button
        className="p-2 text-gray-400 hover:text-orange-400 hover:bg-gray-700 rounded transition-colors mr-3"
        style={{ WebkitAppRegion: 'no-drag' } as any}
        onClick={handleHomeClick}
        title="返回主页"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      </button>

      {/* 地址栏 */}
      <div className="flex-1 flex items-center bg-gray-700 rounded px-3 py-1.5" style={{ WebkitAppRegion: 'no-drag' } as any}>
        <svg className="w-4 h-4 text-gray-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={(e) => e.target.select()}
          className="flex-1 bg-transparent text-white text-sm outline-none"
          placeholder="搜索或输入网址"
        />
      </div>

      {/* 更多选项 */}
      <button className="p-2 ml-3 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors" style={{ WebkitAppRegion: 'no-drag' } as any}>
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>
    </div>
  )
}

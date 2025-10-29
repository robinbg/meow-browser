import WindowControls from './WindowControls'

interface Tab {
  id: string
  title: string
  url: string
  favicon?: string
}

interface TabBarProps {
  tabs: Tab[]
  activeTabId: string
  onTabChange: (tabId: string) => void
  onTabClose: (tabId: string) => void
  onAddTab: () => void
}

export default function TabBar({ tabs, activeTabId, onTabChange, onTabClose, onAddTab }: TabBarProps) {
  return (
    <div className="flex items-center bg-gray-900 border-b border-gray-700 px-2" style={{ height: 40, WebkitAppRegion: 'drag' } as any}>
      {/* 标签页列表 */}
      <div className="flex flex-1 overflow-x-auto" style={{ WebkitAppRegion: 'no-drag' } as any}>
        {tabs.map(tab => (
          <div
            key={tab.id}
            className={`flex items-center px-3 py-1 mr-1 rounded-t cursor-pointer group min-w-[120px] max-w-[200px] ${
              tab.id === activeTabId
                ? 'bg-gray-800 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
            onClick={() => onTabChange(tab.id)}
          >
            {/* Favicon */}
            {tab.favicon ? (
              <img src={tab.favicon} className="w-4 h-4 mr-2" alt="" />
            ) : (
              <div className="w-4 h-4 mr-2 rounded bg-gray-600" />
            )}

            {/* 标题 */}
            <span className="flex-1 truncate text-sm">{tab.title}</span>

            {/* 关闭按钮 */}
            <button
              className="ml-2 p-1 hover:bg-gray-500 rounded opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => {
                e.stopPropagation()
                onTabClose(tab.id)
              }}
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        ))}

        {/* 新建标签页按钮 */}
        <button
          className="px-3 py-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
          onClick={onAddTab}
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      {/* 窗口控制按钮 */}
      <WindowControls />
    </div>
  )
}

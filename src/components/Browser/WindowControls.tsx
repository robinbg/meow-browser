/**
 * 窗口控制按钮组件（最小化、最大化/还原、关闭）
 */
export default function WindowControls() {
  const handleMinimize = () => {
    if (window.electronAPI?.minimizeWindow) {
      window.electronAPI.minimizeWindow()
    }
  }

  const handleMaximize = () => {
    if (window.electronAPI?.maximizeWindow) {
      window.electronAPI.maximizeWindow()
    }
  }

  const handleClose = () => {
    if (window.electronAPI?.closeWindow) {
      window.electronAPI.closeWindow()
    }
  }

  return (
    <div className="flex items-center gap-0" style={{ WebkitAppRegion: 'no-drag' } as any}>
      {/* 最小化 */}
      <button
        onClick={handleMinimize}
        className="w-12 h-10 flex items-center justify-center text-white hover:bg-gray-700 transition-colors"
        title="最小化"
      >
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 10 1">
          <rect width="10" height="1" />
        </svg>
      </button>

      {/* 最大化/还原 */}
      <button
        onClick={handleMaximize}
        className="w-12 h-10 flex items-center justify-center text-white hover:bg-gray-700 transition-colors"
        title="最大化"
      >
        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="1" viewBox="0 0 10 10">
          <rect x="0.5" y="0.5" width="9" height="9" />
        </svg>
      </button>

      {/* 关闭 */}
      <button
        onClick={handleClose}
        className="w-12 h-10 flex items-center justify-center text-white hover:bg-red-600 transition-colors"
        title="关闭"
      >
        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 10 10">
          <path d="M1 1 L9 9 M9 1 L1 9" />
        </svg>
      </button>
    </div>
  )
}

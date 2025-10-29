import { useState, useRef, useEffect } from 'react'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
}

export default function TutorChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '你好！我是你的AI编程教练。我会通过提问引导你思考，而不是直接给出答案。有什么问题想讨论吗？',
      timestamp: Date.now()
    }
  ])
  const [input, setInput] = useState('')
  const [isDisabled, setIsDisabled] = useState(false)
  const [contestWarning, setContestWarning] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // 监听比赛状态
  useEffect(() => {
    window.electronAPI?.onContestStatusChanged((status: any) => {
      if (status.isInContest) {
        setIsDisabled(true)
        setContestWarning(true)
      } else {
        setIsDisabled(false)
        setContestWarning(false)
      }
    })
  }, [])

  const handleSend = async () => {
    if (!input.trim() || isDisabled) return

    const userMessage: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: Date.now()
    }

    const currentInput = input.trim()
    setMessages([...messages, userMessage])
    setInput('')

    // 调用后端AI服务
    try {
      // 动态导入 AI 客户端
      const { aiClient } = await import('../../services/ai-client')

      // 转换消息格式（移除 timestamp 字段）
      const apiMessages = messages.map(m => ({
        role: m.role,
        content: m.content
      }))

      const response = await aiClient.chat([
        ...apiMessages,
        { role: 'user', content: currentInput }
      ])

      const aiResponse: Message = {
        role: 'assistant',
        content: response.message,
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, aiResponse])
    } catch (error: any) {
      const errorMessage: Message = {
        role: 'assistant',
        content: `❌ 抱歉，遇到了错误：\n\n${error.message}\n\n💡 提示：\n1. 确保后端服务已启动: cd packages/backend && npm start\n2. 检查网络连接是否正常\n3. 查看控制台了解详细错误`,
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, errorMessage])
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* 比赛警告 */}
      {contestWarning && (
        <div className="bg-yellow-900 border-b border-yellow-700 px-4 py-2">
          <div className="flex items-center text-yellow-300 text-sm">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span>比赛进行中，AI辅导已禁用</span>
          </div>
        </div>
      )}

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                message.role === 'user'
                  ? 'bg-meow-600 text-white'
                  : 'bg-gray-800 text-gray-200'
              }`}
            >
              {message.role === 'assistant' && (
                <div className="flex items-center mb-1">
                  <svg className="w-4 h-4 mr-1 text-meow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                  <span className="text-xs text-gray-400">AI教练</span>
                </div>
              )}
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              <div className="text-xs text-gray-400 mt-1">
                {new Date(message.timestamp).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入框 */}
      <div className="border-t border-gray-700 p-4">
        <div className="flex items-end space-x-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            disabled={isDisabled}
            placeholder={isDisabled ? '比赛期间AI辅导不可用' : '输入你的问题... (Shift+Enter 换行)'}
            className="flex-1 bg-gray-800 text-white rounded px-3 py-2 text-sm outline-none resize-none disabled:opacity-50 disabled:cursor-not-allowed"
            rows={3}
          />
          <button
            onClick={handleSend}
            disabled={isDisabled || !input.trim()}
            className="px-4 py-2 bg-meow-600 hover:bg-meow-700 text-white rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>

        <div className="mt-2 text-xs text-gray-500">
          提示：AI会通过提问引导你思考，而不是直接给出答案
        </div>
      </div>
    </div>
  )
}

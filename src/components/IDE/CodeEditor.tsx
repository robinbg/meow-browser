import { useState, useRef } from 'react'
import Editor from '@monaco-editor/react'

const DEFAULT_CPP_CODE = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(0);

    // Your code here

    return 0;
}`

export default function CodeEditor() {
  const [code, setCode] = useState(DEFAULT_CPP_CODE)
  const [language, setLanguage] = useState('cpp')
  const [output, setOutput] = useState('')
  const [isCompiling, setIsCompiling] = useState(false)
  const editorRef = useRef<any>(null)

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor
  }

  const handleCompile = async () => {
    setIsCompiling(true)
    setOutput('编译中...')

    try {
      const result = await window.electronAPI.compile(code, language)
      if (result.success) {
        setOutput(`✓ 编译成功\n${result.output || ''}`)
      } else {
        setOutput(`✗ 编译失败\n${result.error}`)
      }
    } catch (error: any) {
      setOutput(`✗ 编译错误\n${error.message}`)
    } finally {
      setIsCompiling(false)
    }
  }

  const handleRun = async () => {
    setOutput('运行中...')
    // TODO: 实现运行逻辑
  }

  const handleSubmit = () => {
    // TODO: 提交到OJ平台
    alert('提交功能开发中')
  }

  return (
    <div className="flex flex-col h-full">
      {/* 工具栏 */}
      <div className="flex items-center justify-between bg-gray-800 px-4 py-2 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-gray-700 text-white text-sm rounded px-2 py-1 outline-none"
          >
            <option value="cpp">C++</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="go">Go</option>
          </select>

          <button
            onClick={() => setCode(DEFAULT_CPP_CODE)}
            className="text-xs text-gray-400 hover:text-white transition-colors"
          >
            重置
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleCompile}
            disabled={isCompiling}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors disabled:opacity-50"
          >
            {isCompiling ? '编译中...' : '编译'}
          </button>
          <button
            onClick={handleRun}
            className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded transition-colors"
          >
            运行
          </button>
          <button
            onClick={handleSubmit}
            className="px-3 py-1 bg-meow-600 hover:bg-meow-700 text-white text-sm rounded transition-colors"
          >
            提交
          </button>
        </div>
      </div>

      {/* 编辑器 */}
      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          language={language === 'cpp' ? 'cpp' : language}
          value={code}
          onChange={(value) => setCode(value || '')}
          onMount={handleEditorDidMount}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            wordWrap: 'on',
          }}
        />
      </div>

      {/* 输出面板 */}
      {output && (
        <div className="h-32 bg-gray-950 border-t border-gray-700 overflow-auto">
          <div className="p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-400 font-medium">输出</span>
              <button
                onClick={() => setOutput('')}
                className="text-xs text-gray-400 hover:text-white transition-colors"
              >
                清空
              </button>
            </div>
            <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap">
              {output}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}

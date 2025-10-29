# Meow Browser - 快速参考

## 🚀 快速启动

```powershell
# 方法 1: 使用启动脚本（推荐）
cd H:\meow-agent\meow-browser
.\start-dev.bat

# 方法 2: 使用 npm 命令
cd H:\meow-agent\meow-browser
npm run dev
```

## 📋 常用命令速查

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发模式 |
| `npm run build` | 完整构建 |
| `npm run build:win` | 构建 Windows 版本 |
| `npx vite` | 仅启动前端服务器 |
| `npx vite build` | 仅构建前端 |

## 🔧 快速修复

### 遇到问题？先试试这个

```powershell
# 万能重置（删除所有依赖和缓存）
rmdir /s /q node_modules
rmdir /s /q dist
rmdir /s /q dist-electron
rmdir /s /q node_modules\.vite
del package-lock.json
npm install
npm run dev
```

### 端口被占用

```powershell
# 查找占用 5173 端口的进程
netstat -ano | findstr :5173

# 结束进程（替换 <PID> 为实际进程 ID）
taskkill /PID <PID> /F
```

## 📁 重要文件位置

| 路径 | 说明 |
|------|------|
| `src/` | React 前端代码 |
| `electron-main/` | Electron 主进程 |
| `src/components/Browser/` | 浏览器组件 |
| `src/services/` | 服务层（AI、爬虫等） |
| `vite.config.ts` | Vite 配置 |
| `package.json` | 项目配置 |

## 🐛 调试快捷键

| 快捷键 | 功能 |
|--------|------|
| `F12` 或 `Ctrl+Shift+I` | 打开/关闭 DevTools |
| `Ctrl+R` | 重新加载页面 |
| `Ctrl+C` | 停止开发服务器 |

## 📝 代码片段

### 添加新的 IPC Handler

```typescript
// electron-main/database.ts
ipcMain.handle('db:your-function', async (event, param) => {
  const database = getDatabase()
  // 你的数据库操作
  return result
})
```

### 在前端调用 IPC

```typescript
// src/components/YourComponent.tsx
const result = await window.electron.invoke('db:your-function', param)
```

### 添加新路由

```typescript
// src/App.tsx
const [activeTab, setActiveTab] = useState<'home' | 'browser' | 'ide' | 'ai' | 'your-tab'>('home')

// 添加标签切换按钮
<button onClick={() => setActiveTab('your-tab')}>Your Tab</button>

// 添加内容区域
{activeTab === 'your-tab' && <YourComponent />}
```

## 🔍 日志搜索关键词

在 DevTools Console 或终端中搜索：

| 关键词 | 说明 |
|--------|------|
| `[Main]` | Electron 主进程日志 |
| `[Database]` | 数据库操作日志 |
| `[Meow]` | 浏览器功能日志 |
| `[AI]` | AI 服务日志 |
| `[Index]` | React 应用初始化日志 |
| `ERROR` | 错误信息 |

## 🌐 重要 URL

| URL | 说明 |
|-----|------|
| http://localhost:5173 | Vite 开发服务器 |
| http://localhost:3001 | 后端 API 服务器 |
| http://localhost:3001/health | 后端健康检查 |

## 📦 项目依赖

### 核心依赖
- **React 18** - UI 框架
- **TypeScript** - 类型系统
- **Vite** - 构建工具
- **Electron** - 桌面应用框架
- **Tailwind CSS** - 样式框架

### 功能依赖
- **Monaco Editor** - 代码编辑器
- **better-sqlite3** - SQLite 数据库
- **marked** - Markdown 渲染

## 🎯 开发检查清单

开始开发前确认：
- [ ] Node.js 已安装（v18+）
- [ ] 依赖已安装（`npm install`）
- [ ] 开发服务器能正常启动
- [ ] Electron 窗口能打开
- [ ] DevTools 能正常使用

## 📚 文档链接

- [详细开发指南](./WINDOWS_DEV_GUIDE.md)
- [问题排查指南](./TROUBLESHOOTING.md)
- [构建说明](./BUILD_INSTRUCTIONS.md)
- [项目 README](./README.md)

## 💡 小贴士

1. **修改 Electron 主进程代码后需要重启应用**
2. **修改 React 代码会自动热更新**
3. **遇到奇怪问题先清理缓存**
4. **使用 DevTools 查看网络请求和错误**
5. **查看终端日志了解主进程状态**

---

**立即开始开发**：
```powershell
cd H:\meow-agent\meow-browser
npm run dev
```

Happy Coding! 🐱✨

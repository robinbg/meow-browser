# Meow Browser - Windows 开发指南

## 环境要求

- Windows 10/11
- Node.js 18+ (推荐使用 LTS 版本)
- Git for Windows
- Visual Studio Code (可选，推荐安装)

## 快速开始

### 1. 安装 Node.js

如果还没有安装 Node.js：

1. 访问 https://nodejs.org/
2. 下载并安装 LTS 版本（推荐 v18 或 v20）
3. 安装时确保勾选 "Add to PATH" 选项

验证安装：
```powershell
node --version
npm --version
```

### 2. 打开项目

在 Windows PowerShell 或 CMD 中：

```powershell
cd H:\meow-agent\meow-browser
```

或者在 Windows 资源管理器中打开 `H:\meow-agent\meow-browser` 文件夹，右键选择 "在终端中打开"。

### 3. 安装依赖

```powershell
npm install
```

这会安装所有需要的依赖包，可能需要几分钟时间。

### 4. 启动开发模式

```powershell
npm run dev
```

这会：
- 启动 Vite 开发服务器 (http://localhost:5173)
- 自动编译 Electron 主进程代码
- 启动 Electron 窗口并加载应用

**首次启动可能需要下载 Electron 二进制文件，请耐心等待。**

## 开发模式说明

### 开发模式的优势

在开发模式下：
- ✅ 支持热更新 (HMR) - 修改代码后自动刷新
- ✅ 使用 ES modules - 不需要打包，模块可以动态加载
- ✅ DevTools 自动打开 - 方便调试
- ✅ 详细的错误信息 - 包含源码映射
- ✅ 快速启动 - 不需要完整构建

### 开发工作流

1. **启动开发服务器**：
   ```powershell
   npm run dev
   ```

2. **修改代码**：
   - 前端代码（`src/` 目录）：保存后自动热更新
   - Electron 主进程代码（`electron-main/` 目录）：需要重启应用

3. **调试**：
   - 浏览器 DevTools 会自动打开
   - 按 `Ctrl+Shift+I` 可以手动打开/关闭 DevTools
   - 查看 Console 可以看到所有日志

4. **停止开发服务器**：
   - 在终端按 `Ctrl+C`
   - 或直接关闭 Electron 窗口

## 项目结构

```
meow-browser/
├── src/                          # React 前端代码
│   ├── components/              # React 组件
│   │   ├── Browser/            # 浏览器相关组件
│   │   ├── HomePage/           # 主页组件
│   │   ├── IDE/                # IDE 组件
│   │   └── ...
│   ├── services/               # 服务层
│   │   ├── ai-service.ts       # AI 服务
│   │   └── profile-analyzer.ts # 用户画像分析
│   ├── App.tsx                 # 主应用组件
│   └── main.tsx                # React 入口
├── electron-main/               # Electron 主进程代码
│   ├── main.ts                 # Electron 主进程入口
│   ├── preload.ts              # 预加载脚本
│   └── database.ts             # 数据库操作
├── public/                      # 静态资源
├── dist/                        # 构建输出（开发时自动生成）
├── dist-electron/               # Electron 构建输出
└── package.json                # 项目配置
```

## 常用命令

### 开发命令

```powershell
# 启动开发模式
npm run dev

# 仅构建前端（不启动 Electron）
npx vite build

# 仅启动前端开发服务器
npx vite
```

### 构建命令（用于生产）

```powershell
# 构建 Windows 版本
npm run build:win

# 完整构建（包括打包）
npm run build
```

## 功能开发指南

### 当前实现的功能

1. **浏览器功能**
   - 多标签页管理
   - 地址栏导航
   - WebView 加载外部网站
   - 登录检测（Codeforces, Luogu, LeetCode）

2. **数据爬取**
   - Codeforces 提交记录爬取
   - 用户权限管理
   - 本地 SQLite 数据库存储

3. **AI 功能**
   - AI 辅导对话
   - 苏格拉底式提问
   - 代码审查

### 待实现的功能

1. **主页完善**
   - OJ 账号绑定 UI
   - 比赛复盘界面
   - 用户画像展示

2. **数据爬取扩展**
   - Luogu 爬取器实现
   - LeetCode 爬取器实现
   - 代码内容爬取（需要从提交页面抓取）

3. **用户画像分析**
   - 题目类型统计
   - 做题习惯分析
   - 弱点识别

## 调试技巧

### 查看日志

开发模式下，所有日志会输出到：
1. **Electron DevTools Console** - 前端日志
2. **终端窗口** - 主进程日志

搜索特定标签的日志：
- `[Main]` - Electron 主进程
- `[Database]` - 数据库操作
- `[Meow]` - 浏览器功能
- `[AI]` - AI 服务

### 常见问题

#### 1. 端口被占用

```
Error: listen EADDRINUSE: address already in use :::5173
```

**解决方法**：
```powershell
# 查找占用 5173 端口的进程
netstat -ano | findstr :5173

# 结束该进程（替换 PID）
taskkill /PID <进程ID> /F
```

#### 2. Electron 窗口空白

检查：
- 浏览器 DevTools Console 中是否有错误
- 终端中是否有 `VITE ready in` 的提示
- 访问 http://localhost:5173 是否能在浏览器中打开

#### 3. 模块未找到错误

```powershell
# 清理并重新安装依赖
rm -r node_modules
rm package-lock.json
npm install
```

#### 4. TypeScript 类型错误

```powershell
# 重新生成类型定义
npx tsc --noEmit
```

## 测试当前功能

### 测试浏览器功能

1. 启动开发模式：`npm run dev`
2. 应该看到主页（🐱 喵喵 Agent）
3. 测试导航：
   - 在地址栏输入 `https://codeforces.com`
   - 按 Enter 应该能打开 Codeforces

### 测试登录检测

1. 在 Codeforces 上登录你的账号
2. 登录后应该弹出权限请求对话框
3. 点击 "授权" 应该开始爬取数据

### 测试 AI 功能

1. 打开 IDE 标签页
2. 在代码编辑器中输入一些代码
3. 点击 "AI 辅导" 按钮
4. 应该能看到 AI 的响应

## 在 VS Code 中开发

### 推荐的扩展

1. **ESLint** - 代码检查
2. **Prettier** - 代码格式化
3. **TypeScript Vue Plugin (Volar)** - TypeScript 支持
4. **Tailwind CSS IntelliSense** - Tailwind 自动完成

### VS Code 调试配置

在 `.vscode/launch.json` 中添加：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Electron Main",
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}",
      "runtimeExecutable": "npm",
      "args": ["run", "dev"],
      "outputCapture": "std"
    }
  ]
}
```

## 与后端服务集成

### 启动后端服务（如果需要 AI 功能）

在另一个终端中：

```powershell
cd H:\meow-agent\packages\backend
npm start
```

后端服务会在 http://localhost:3001 运行。

### 配置后端地址

如果后端地址不同，在 `src/config.ts` 中修改：

```typescript
export const config = {
  api: {
    baseURL: 'http://localhost:3001',  // 修改为你的后端地址
    timeout: 30000,
  },
  // ...
}
```

## 提交代码前检查

```powershell
# 类型检查
npx tsc --noEmit

# 代码格式化
npx prettier --write src/

# 运行构建测试
npm run build:win
```

## 获取帮助

如果遇到问题：

1. 检查终端和 DevTools Console 的错误信息
2. 查看 `README.md` 和相关文档
3. 搜索 GitHub Issues
4. 在开发群中询问

## 下一步

现在你可以：

1. ✅ 在 Windows 中启动开发模式
2. ✅ 测试当前已实现的功能
3. ✅ 开始开发新功能
4. ✅ 修复已知的 bug

**立即开始**：
```powershell
cd H:\meow-agent\meow-browser
npm run dev
```

祝开发顺利！🐱

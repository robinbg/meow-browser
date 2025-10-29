# Meow Browser 快速开始指南

## 📦 安装依赖

确保你的系统满足以下要求：
- Node.js >= 18.0.0
- npm >= 9.0.0

进入项目目录并安装依赖：

\`\`\`bash
cd meow-browser
npm install
\`\`\`

**注意**: 首次安装可能需要较长时间，因为需要下载 Electron 和其他大型依赖。

## ⚙️ 配置环境变量

1. 复制环境变量模板：

\`\`\`bash
cp .env.example .env
\`\`\`

2. 编辑 `.env` 文件，填入你的 OpenAI API 密钥：

\`\`\`
OPENAI_API_KEY=sk-your-actual-api-key-here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4
\`\`\`

如果你使用国内的 API 代理服务，修改 `OPENAI_BASE_URL`。

## 🚀 启动应用

### 开发模式

\`\`\`bash
npm run electron:dev
\`\`\`

这会启动：
- Vite 开发服务器（前端热重载）
- Electron 应用窗口

首次启动可能需要等待 10-30 秒，直到看到浏览器窗口。

### 常见启动问题

**问题 1**: 窗口显示空白

**解决方案**: 等待 Vite 编译完成，查看终端输出是否有 `VITE v5.x.x ready in xxx ms`。

**问题 2**: 端口冲突

**解决方案**: 如果 5173 端口被占用，修改 `vite.config.ts` 中的 `server.port`。

**问题 3**: Electron 安装失败

**解决方案**:
\`\`\`bash
# 使用国内镜像
export ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
\`\`\`

## 🎯 第一次使用

### 1. 打开 Codeforces

在地址栏输入：`https://codeforces.com`

### 2. 登录账号

在网页中登录你的 Codeforces 账号（浏览器会保存登录状态）。

### 3. 打开侧边栏

点击右侧的侧边栏按钮，切换到：
- **编辑器**: 编写代码
- **AI辅导**: 与AI教练对话
- **画像**: 查看你的学习数据（开发中）

### 4. 测试代码捕获

1. 打开任意题目页面，例如：`https://codeforces.com/problemset/problem/1/A`
2. 点击 "Submit"
3. 提交代码后，查看终端日志，应该看到 `[Meow Browser] Form submitted`

### 5. 使用 IDE

在侧边栏的"编辑器"标签中：
- 编写代码
- 选择语言（C++/Python/Java/Go）
- 点击"编译"按钮（功能开发中）

### 6. AI 辅导

切换到"AI辅导"标签：
- 输入你的问题
- AI会通过提问引导你思考
- **注意**: 比赛期间会自动禁用

## 🔍 调试技巧

### 打开开发者工具

- 主窗口: `Ctrl+Shift+I` (Windows/Linux) 或 `Cmd+Option+I` (Mac)
- 强制重新加载: `Ctrl+R`

### 查看日志

**主进程日志**（Electron）:
- 查看启动终端的输出
- 所有 `[Database]`, `[Meow Browser]` 开头的日志

**渲染进程日志**（React）:
- 打开 DevTools Console
- 查看前端组件的日志

**Content Script 日志**（注入脚本）:
- 在 Codeforces 页面按 F12
- 查看 `[Meow Browser]` 开头的日志

### 清空数据库

如果需要重置所有数据：

\`\`\`bash
# 找到用户数据目录
# Windows: %APPDATA%/meow-browser/
# macOS: ~/Library/Application Support/meow-browser/
# Linux: ~/.config/meow-browser/

# 删除数据库文件
rm meow-browser.db
\`\`\`

## 🛠️ 开发指南

### 修改前端代码

编辑 `src/` 目录下的文件，Vite 会自动热重载。

### 修改 Electron 主进程

编辑 `electron-main/` 目录下的文件后，需要重启应用：
1. 在终端按 `Ctrl+C` 停止
2. 重新运行 `npm run electron:dev`

### 添加新功能

参考 [README.md](./README.md) 中的"开发指南"章节。

## 📚 下一步

- 阅读 [MEOW_BROWSER_DESIGN.md](../MEOW_BROWSER_DESIGN.md) 了解完整的设计文档
- 查看 [README.md](./README.md) 了解功能开发状态
- 探索代码库，了解各模块的实现

## 🐛 遇到问题？

1. 检查 Node.js 版本: `node --version`
2. 清理依赖重新安装: `rm -rf node_modules && npm install`
3. 查看 GitHub Issues 或提交新 Issue

## 📝 反馈

如果你有任何建议或发现 bug，欢迎：
- 提交 GitHub Issue
- 加入我们的讨论群
- 直接提交 Pull Request

祝你编程愉快！🎉

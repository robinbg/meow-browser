# Meow Browser - 竞赛编程专用浏览器

一款为竞赛编程选手打造的智能浏览器，集成IDE、AI启发式辅导、代码自动抓取、比赛检测和赛后复盘等功能。

## 核心功能

### 🌐 浏览器核心
- 基于 Electron + Chromium
- 多标签页管理
- 用户登录状态保持（Codeforces、洛谷等）
- 自动保存浏览历史

### 💻 集成IDE
- Monaco Editor（VS Code编辑器内核）
- 支持 C++、Python、Java、Go 等语言
- 语法高亮、智能补全、代码格式化
- 本地编译运行（开发中）
- 代码模板系统（开发中）

### 🤖 AI启发式辅导
- 苏格拉底式提问，引导思考而非直接给答案
- 上下文感知（题目信息、用户历史）
- **比赛期间自动禁用**
- 代码审查和思路引导

### 📊 自动代码抓取
- 监听每次提交，自动保存代码
- 追踪判题结果（AC/WA/TLE等）
- 记录运行时间和内存消耗
- 完整的提交历史版本管理

### 🏆 比赛检测与复盘
- 自动识别比赛状态（Official/Virtual/Practice）
- 比赛期间禁用AI辅导
- 赛后自动生成复盘报告（开发中）
- 失误分析和改进建议（开发中）

### 📈 用户画像系统
- 知识点掌握度分析
- 薄弱点识别
- 智能题目推荐（错题+新题）
- 学习曲线追踪

## 技术栈

- **前端**: React 18 + TypeScript + Tailwind CSS
- **桌面**: Electron 28
- **编辑器**: Monaco Editor
- **数据库**: SQLite (better-sqlite3)
- **AI**: OpenAI API
- **构建**: Vite

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装依赖

\`\`\`bash
npm install
\`\`\`

### 配置环境变量

复制 `.env.example` 到 `.env` 并填写配置：

\`\`\`bash
cp .env.example .env
\`\`\`

编辑 `.env` 文件：

\`\`\`
OPENAI_API_KEY=your_api_key_here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4
\`\`\`

### 开发模式

\`\`\`bash
npm run electron:dev
\`\`\`

这会同时启动：
- Vite 开发服务器（前端热重载）
- Electron 应用

### 构建生产版本

\`\`\`bash
npm run electron:build
\`\`\`

构建完成后，安装包位于 `dist/` 目录。

## 项目结构

\`\`\`
meow-browser/
├── electron-main/           # Electron 主进程
│   ├── main.ts             # 主进程入口
│   ├── preload.ts          # 预加载脚本
│   └── database.ts         # 数据库操作
│
├── src/                    # React 前端
│   ├── components/
│   │   ├── Browser/        # 浏览器UI组件
│   │   ├── IDE/            # 代码编辑器
│   │   ├── Tutor/          # AI辅导界面
│   │   ├── Review/         # 复盘系统
│   │   └── Profile/        # 用户画像
│   │
│   ├── services/           # 业务逻辑
│   │   ├── profile-analyzer.ts
│   │   ├── ai-service.ts
│   │   └── contest-analyzer.ts
│   │
│   ├── stores/             # 状态管理（Zustand）
│   └── data/               # 知识图谱数据
│
├── content-scripts/        # 注入脚本
│   └── codeforces-capture.ts
│
└── prompts/                # AI Prompts
    └── socratic-tutor.txt
\`\`\`

## 功能开发状态

### ✅ 已完成
- [x] 基础浏览器框架
- [x] 多标签页管理
- [x] Monaco Editor 集成
- [x] 侧边栏 UI（编辑器、AI辅导、画像）
- [x] 数据库架构
- [x] Codeforces 代码捕获脚本
- [x] 比赛检测逻辑
- [x] 用户画像分析服务（迁移自现有代码）

### 🚧 开发中
- [ ] 代码编译运行
- [ ] AI辅导对话功能
- [ ] 判题结果追踪
- [ ] 用户画像可视化
- [ ] 题目推荐系统
- [ ] 赛后复盘分析

### 📋 计划中
- [ ] 支持洛谷、AtCoder 等平台
- [ ] 代码模板管理
- [ ] 云同步功能
- [ ] 数据导出
- [ ] 团队协作功能

## 重用的代码

本项目重用了以下现有功能：

1. **用户画像分析** (`packages/backend/src/services/profile-analyzer.js`)
   - 知识点掌握度分析
   - 薄弱点识别
   - 推荐系统

2. **AI服务** (`packages/backend/src/services/ai-service.js`)
   - 苏格拉底式辅导
   - 代码讲解

3. **比赛分析** (`packages/backend/src/services/contest-analyzer.js`)
   - 比赛表现分析
   - 复盘报告生成

4. **知识图谱** (`packages/backend/src/data/`)
   - XCPC 知识图谱
   - OI 知识图谱

## 开发指南

### 添加新的 OJ 平台支持

1. 在 `content-scripts/` 创建新的捕获脚本，如 `luogu-capture.ts`
2. 在 `electron-main/main.ts` 的 `injectContentScripts` 函数中添加URL匹配
3. 更新数据库 schema 以支持新平台

### 修改 AI Prompt

编辑 `prompts/socratic-tutor.txt` 文件来调整AI辅导的行为。

### 调试技巧

- 开发模式下，按 `Ctrl+Shift+I` 打开 DevTools
- 主进程日志：查看终端输出
- 渲染进程日志：查看 DevTools Console
- Content Script 日志：在注入的网页中打开 DevTools

## 常见问题

### Q: 为什么 webview 显示空白？

A: 检查 `electron-main/main.ts` 中的 `webPreferences.webSecurity` 设置。

### Q: 如何调试 Content Script？

A: 在 Codeforces 页面按 F12 打开 DevTools，查看 Console 输出。

### Q: AI 辅导没有响应？

A: 检查 `.env` 文件中的 `OPENAI_API_KEY` 是否正确配置。

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 致谢

- [Electron](https://www.electronjs.org/)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/)
- [Codeforces](https://codeforces.com/)

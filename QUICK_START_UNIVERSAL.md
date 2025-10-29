# 通用OJ集成 - 快速开始指南

## 功能概述

当用户访问并登录任何OJ网站（Codeforces、洛谷、LeetCode等）后：
1. **AI自动检测**是否为OJ平台
2. **自动询问用户**是否授权爬取数据
3. **通用爬虫**自动获取提交记录、比赛数据、代码
4. **LLM分析**生成用户画像和比赛复盘
5. **主页展示**分析结果和推荐题目

## 快速集成（3步）

### 步骤1: 更新App.tsx使用通用组件

编辑 `meow-browser/src/App.tsx`:

```typescript
import { useState } from 'react'
import BrowserViewUniversal from './components/Browser/BrowserView-Universal'
import Sidebar from './components/Sidebar'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-900">
      {/* 主浏览器区域 - 使用通用版本 */}
      <div className="flex-1 flex flex-col">
        <BrowserViewUniversal />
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
```

### 步骤2: 更新主页使用增强版本

编辑 `meow-browser/src/components/Browser/BrowserView-Universal.tsx` 第4行:

```typescript
import HomePage from './HomePage-Enhanced'  // 使用增强版主页
```

### 步骤3: 确保后端服务运行

```bash
# 终端1: 启动后端
cd packages/backend
npm install
npm start

# 终端2: 启动Meow Browser
cd meow-browser
npm install
npm run dev
```

完成！现在你的Meow Browser已经支持通用OJ集成了。

## 测试流程

### 测试Codeforces

1. 在Meow Browser中访问 `https://codeforces.com`
2. 登录你的账号
3. 等待3-10秒，会自动弹出授权对话框
4. 点击"开始分析"
5. 等待爬取完成（显示进度条）
6. 点击"主页"查看分析结果

### 测试洛谷

1. 在Meow Browser中访问 `https://www.luogu.com.cn`
2. 登录你的账号
3. 等待自动检测
4. 授权并爬取
5. 查看分析结果

### 测试其他OJ

同样的流程适用于：
- LeetCode (leetcode.com / leetcode.cn)
- AtCoder (atcoder.jp)
- 牛客 (nowcoder.com)
- 任何其他OJ平台

## 工作原理

```
┌─────────────────────────────────────────────┐
│   用户访问OJ网站（如codeforces.com）          │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│  每10秒自动检测：AI分析页面                   │
│  - 是否为OJ平台？                            │
│  - 用户是否已登录？                          │
│  - 用户名是什么？                            │
└──────────────┬──────────────────────────────┘
               │
               ▼ YES, OJ平台且已登录
┌─────────────────────────────────────────────┐
│  弹出授权对话框                               │
│  "检测到Codeforces，是否授权爬取数据？"        │
└──────────────┬──────────────────────────────┘
               │
               ▼ 用户点击"开始分析"
┌─────────────────────────────────────────────┐
│  通用爬虫启动                                 │
│  1. AI分析页面结构，找到提交记录链接          │
│  2. 自动导航到提交记录页面                    │
│  3. AI提取所有提交数据                        │
│  4. 为每个提交获取完整代码                    │
│  5. 导航到比赛页面，提取比赛数据              │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│  保存到本地数据库（SQLite）                   │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│  调用后端API进行AI分析                        │
│  POST /api/profile/generate                 │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│  后端LLM生成：                                │
│  - 用户画像（知识点掌握、薄弱点）             │
│  - 学习特征（学习风格）                       │
│  - 题目推荐（针对性练习）                     │
│  - 比赛复盘（每场比赛的分析）                 │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│  主页展示分析结果                             │
│  - 能力画像标签页                            │
│  - 推荐题目                                  │
│  - 比赛复盘                                  │
└─────────────────────────────────────────────┘
```

## 关键配置

### AI服务配置

编辑 `meow-browser/src/config.ts`:

```typescript
export const config = {
  api: {
    baseURL: 'http://localhost:3005',  // 后端API地址
    timeout: 30000
  },
  limits: {
    aiRequestsPerDay: 100  // 每日AI请求限制
  },
  app: {
    version: '0.1.0'
  }
}
```

### 后端配置

编辑 `packages/backend/.env`:

```env
# OpenAI配置
OPENAI_API_KEY=your_openai_api_key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4

# 数据库
DATABASE_URL=postgresql://user:password@localhost:5432/meow_agent

# 服务器
PORT=3005
```

## 自定义检测规则

如果需要微调检测逻辑，编辑 `src/services/universal-oj-detector.ts`:

```typescript
// 调整检测提示词
const prompt = `分析以下网页信息，判断这是否是算法竞赛/在线评测(OJ)平台。

OJ平台的典型特征：
1. 有题目列表、题库
2. 有提交记录、代码提交功能
3. 有比赛/竞赛功能
4. 有用户排名、Rating系统
5. 有代码编辑器或提交界面

... 你的自定义规则 ...
`
```

## 自定义数据提取

如果需要提取额外的数据字段，编辑 `src/services/universal-scraper.ts`:

```typescript
// 在 extractSubmissions 中添加字段
const prompt = `从这个OJ平台的提交记录页面中提取数据。

请提取：
- problemId: 题目ID
- problemName: 题目名称
- code: 代码
- language: 编程语言
- verdict: 判题结果
... 你的自定义字段 ...
`
```

## 常见问题

### Q: 为什么没有弹出授权对话框？

A: 可能的原因：
1. 用户未登录 - 请确保已登录OJ账号
2. 检测未完成 - 等待10-20秒
3. AI服务不可用 - 检查后端是否运行
4. 已授权过 - 检查数据库中的 `scraping_permissions` 表

### Q: 爬取速度很慢？

A: 通用爬虫比专用爬虫慢是正常的，因为：
1. 需要多次AI调用分析页面
2. 需要导航多个页面
3. 需要等待页面加载

建议：
- 使用较快的模型（gpt-3.5-turbo）进行数据提取
- 只在必要时获取代码
- 实现增量更新

### Q: AI识别错误？

A: 可以：
1. 调整检测的置信度阈值（默认0.7）
2. 添加URL白名单作为快速路径
3. 允许用户手动触发爬取

### Q: 如何添加新的数据源？

A: 通用爬虫已经支持，只需：
1. 用户访问新OJ网站
2. AI自动识别
3. 自动爬取

无需修改代码！

## 性能优化建议

### 1. 缓存已识别的平台

```typescript
// 在 BrowserView-Universal.tsx 中
const knownOJPlatforms = new Set(['codeforces.com', 'luogu.com.cn'])

if (knownOJPlatforms.has(new URL(url).hostname)) {
  // 跳过AI检测，直接使用
}
```

### 2. 使用较小的模型

```typescript
// 在 ai-client.ts 中
// 检测用 gpt-3.5-turbo
// 分析用 gpt-4
```

### 3. 并行爬取

```typescript
// 在 universal-scraper.ts 中
// 同时爬取提交记录和比赛数据
await Promise.all([
  this.extractSubmissions(username),
  this.extractContests(username)
])
```

## 下一步

1. **测试各个平台**：访问不同的OJ网站测试
2. **查看数据**：检查本地数据库中存储的数据
3. **优化提示词**：根据实际效果调整AI提示词
4. **添加错误处理**：增加重试和错误恢复机制
5. **用户反馈**：收集用户反馈改进检测准确性

## 技术支持

如有问题，请查看：
- 详细文档: `UNIVERSAL_OJ_IMPLEMENTATION.md`
- 后端日志: `packages/backend/logs/`
- 浏览器控制台: 按 F12 查看

---

**恭喜！** 你已经完成了通用OJ集成。现在Meow Browser可以自动识别和分析任何OJ平台的数据了！🎉

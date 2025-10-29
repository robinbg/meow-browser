# Meow Browser 架构更新 - AI 服务设计

## 🔄 架构变更

### ❌ 旧架构（错误）
```
用户电脑
├── Meow Browser.exe
└── 用户配置 .env
    └── OPENAI_API_KEY=用户自己的密钥 ❌
```

**问题**：
- 要求用户自己申请 OpenAI API Key
- 用户体验差（配置复杂）
- 无法统一管理使用量
- 密钥容易泄露

### ✅ 新架构（正确）
```
┌─────────────────┐
│  用户电脑        │
│  Meow Browser   │
└────────┬────────┘
         │ HTTPS
         ↓
┌─────────────────┐
│  云端服务器      │
│  meow-api       │
│  (开发者部署)   │
└────────┬────────┘
         │ 开发者密钥
         ↓
┌─────────────────┐
│  OpenAI API     │
└─────────────────┘
```

**优势**：
- ✅ 用户无需配置，开箱即用
- ✅ 开发者统一管理 API 使用
- ✅ 可以添加使用限制和付费功能
- ✅ 密钥安全，不会泄露

## 🏗️ 实现方案

### 方案 1: 使用现有后端（推荐）

直接使用已有的 `packages/backend` 服务：

```
meow-agent/
├── packages/backend/          # 已有的 Express API
│   ├── src/services/
│   │   ├── ai-service.js     # AI 服务
│   │   └── profile-analyzer.js
│   └── src/routes/
│       └── ai.js              # AI 路由
│
└── meow-browser/              # 桌面应用
    └── 连接到上面的后端 API
```

**步骤**：
1. 启动后端服务：`cd packages/backend && npm start`
2. 桌面应用连接到 `http://localhost:3000/api/ai`
3. 生产环境部署到云服务器（如 Vercel、Railway）

### 方案 2: 嵌入式后端

在 Electron 主进程中内置 Express 服务器：

```typescript
// electron-main/api-server.ts
import express from 'express'
import OpenAI from 'openai'

const app = express()
const openai = new OpenAI({
  apiKey: process.env.MEOW_OPENAI_KEY // 开发者密钥，打包时内置
})

app.post('/api/ai/chat', async (req, res) => {
  const { messages } = req.body
  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages
  })
  res.json(response)
})

app.listen(3100, 'localhost')
```

**优势**: 完全离线工作
**劣势**: API 密钥打包到应用中（可能被逆向工程提取）

### 方案 3: 混合模式（最佳）

```typescript
// 优先使用云端服务，失败时回退到用户自己的密钥（可选）
const AI_ENDPOINTS = [
  'https://api.meowbrowser.com/ai',  // 官方服务（开发者提供）
  'http://localhost:3000/api/ai',     // 本地开发
  'user-provided'                     // 用户自己配置（高级选项）
]
```

## 🚀 推荐实施计划

### Phase 1: 使用现有后端（立即可用）

1. **启动后端服务**
```bash
cd /mnt/h/meow-agent/packages/backend
npm start  # 监听 3004 端口
```

2. **修改桌面应用配置**
```typescript
// src/config.ts
export const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? 'https://api.meowbrowser.com'  // 生产环境（未来部署）
  : 'http://localhost:3004'         // 开发环境
```

3. **前端调用 API**
```typescript
// src/services/ai-client.ts
async function sendMessage(messages: Message[]) {
  const response = await fetch(`${API_BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages })
  })
  return response.json()
}
```

### Phase 2: 部署云端服务

使用 **Vercel** 或 **Railway** 部署后端：

```bash
# 使用 Vercel (推荐)
cd packages/backend
vercel deploy

# 或使用 Railway
railway up
```

配置环境变量：
```
OPENAI_API_KEY=sk-开发者的密钥
OPENAI_BASE_URL=https://api.openai.com/v1
DATABASE_URL=postgresql://...
```

### Phase 3: 用量管理和付费（可选）

添加用户认证和用量限制：

```typescript
// 免费用户：每天 10 次请求
// 付费用户：无限制

app.post('/api/ai/chat', checkAuth, checkQuota, async (req, res) => {
  // 检查用户额度
  const userId = req.user.id
  const usage = await getUsageToday(userId)

  if (usage >= FREE_TIER_LIMIT && !req.user.isPremium) {
    return res.status(429).json({
      error: '今日免费额度已用完，升级到专业版获取无限次数'
    })
  }

  // 调用 OpenAI
  const response = await openai.chat.completions.create(...)

  // 记录使用
  await recordUsage(userId)

  res.json(response)
})
```

## 📝 配置文件更新

### 开发环境

```bash
# packages/backend/.env (开发者配置)
OPENAI_API_KEY=sk-开发者的密钥
PORT=3004
```

### 桌面应用

```typescript
// meow-browser/src/config.ts
export const config = {
  api: {
    baseURL: process.env.API_URL || 'http://localhost:3004',
    timeout: 30000
  },
  features: {
    aiTutor: true,          // AI 辅导功能
    codeCapture: true,      // 代码捕获
    offline: false          // 离线模式（未来）
  }
}
```

## 🔐 安全考虑

### 1. API 限流

```typescript
import rateLimit from 'express-rate-limit'

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100,                  // 最多 100 次请求
  message: '请求过于频繁，请稍后再试'
})

app.use('/api/ai', limiter)
```

### 2. 请求验证

```typescript
// 每个桌面应用实例有唯一 ID
const APP_SECRET = 'meow-browser-secret-key'

app.post('/api/ai/chat', (req, res, next) => {
  const signature = req.headers['x-meow-signature']
  const appId = req.headers['x-meow-app-id']

  // 验证签名
  if (!verifySignature(appId, signature, APP_SECRET)) {
    return res.status(403).json({ error: 'Invalid signature' })
  }

  next()
})
```

### 3. 内容过滤

```typescript
// 防止滥用（过滤恶意内容）
function validateMessage(message: string): boolean {
  const forbiddenKeywords = ['hack', 'crack', '破解']
  return !forbiddenKeywords.some(kw => message.includes(kw))
}
```

## 💰 商业模式（可选）

### 免费版
- 每天 10 次 AI 对话
- 基础功能完全免费
- Codeforces 支持

### 专业版 ($9.99/月)
- 无限 AI 对话
- 优先使用 GPT-4
- 多平台支持（洛谷、AtCoder）
- 云端同步
- 赛后复盘

### 教育版（团队订阅）
- 多用户管理
- 教练仪表盘
- 数据分析

## 📊 用量统计

后端可以收集匿名统计数据：

```typescript
// 每次 AI 请求记录
{
  timestamp: Date.now(),
  userId: 'anonymous-xxx',  // 匿名 ID
  tokens: 150,               // Token 使用量
  model: 'gpt-4',
  responseTime: 1200         // 响应时间(ms)
}

// 每日统计
{
  date: '2025-10-28',
  totalRequests: 1523,
  totalTokens: 234567,
  activeUsers: 456,
  avgResponseTime: 1100
}
```

## 🎯 实施步骤

### 立即可做（本地开发）

1. ✅ 启动现有后端服务
```bash
cd packages/backend
npm start
```

2. ✅ 修改桌面应用连接后端
```typescript
// 替换 window.electronAPI.getEnv('OPENAI_API_KEY')
// 改为 fetch('http://localhost:3004/api/ai/chat')
```

3. ✅ 测试 AI 对话功能

### 短期计划（1-2周）

1. 部署后端到 Vercel/Railway
2. 更新桌面应用配置指向生产 API
3. 添加基础的限流和错误处理

### 长期计划（1-3个月）

1. 实现用户认证系统
2. 添加用量限制和付费功能
3. 监控和分析系统
4. 多地区部署（减少延迟）

## 📖 用户文档更新

### 旧文档（需删除）
```
## 配置 API Key

创建 .env 文件：
OPENAI_API_KEY=sk-你的密钥  ❌
```

### 新文档（正确）
```
## 开始使用

1. 下载并安装 Meow Browser
2. 打开应用，立即使用所有功能
3. 无需任何配置！ ✅

AI 功能由官方服务器提供，免费用户每天可使用 10 次。
```

## 🔧 代码修改清单

需要修改的文件：

1. `meow-browser/src/config.ts` - 添加 API 配置
2. `meow-browser/src/services/ai-client.ts` - 创建 API 客户端
3. `meow-browser/src/components/Tutor/TutorChat.tsx` - 调用新 API
4. `packages/backend/src/routes/ai.js` - 确保路由正确
5. 删除所有 `.env.example` 中的用户 API Key 配置

## 总结

**核心变更**：
- ❌ 用户配置 API Key
- ✅ 开发者提供云端服务

**优势**：
- 更好的用户体验
- 统一管理和监控
- 可以商业化
- 更安全

**实施难度**: 低（现有后端已经有 AI 服务）

---

你的建议非常正确！这是专业产品应该采用的架构。

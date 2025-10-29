# Meow Browser 用户指南（更新版）

## 🎯 AI 功能说明

### ✅ 正确的架构

**AI 功能由开发者提供，用户无需配置任何密钥！**

```
你的电脑                云端服务器          OpenAI
  │                      │                   │
  └── Meow Browser ─────>└── API 服务 ────>└── GPT-4
      (无需配置)           (开发者部署)        (开发者密钥)
```

### 🚀 使用步骤

1. **安装并启动 Meow Browser**
   - 解压便携版 ZIP
   - 双击 `Meow Browser.exe`
   - 无需任何配置！

2. **开始使用 AI 辅导**
   - 点击右侧边栏"AI辅导"标签
   - 直接输入问题
   - AI 立即响应

3. **免费额度**
   - 每天 10 次 AI 对话
   - 足够日常使用
   - 升级到专业版获取无限次数

## 🏗️ 开发者部署指南

如果你是开发者，想要部署自己的 AI 服务：

### 方案 1: 本地开发（推荐）

1. **启动后端服务**
```bash
cd /mnt/h/meow-agent/packages/backend
npm install
npm start  # 监听 3004 端口
```

2. **配置 API Key**
```bash
# packages/backend/.env
OPENAI_API_KEY=sk-你的开发者密钥
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4
PORT=3004
```

3. **启动桌面应用**
```bash
cd /mnt/h/meow-agent/meow-browser
npm run electron:dev
```

应用会自动连接到 `http://localhost:3004`

### 方案 2: 云端部署

#### 使用 Vercel（免费，推荐）

```bash
cd packages/backend

# 安装 Vercel CLI
npm install -g vercel

# 部署
vercel deploy

# 配置环境变量
vercel env add OPENAI_API_KEY
vercel env add OPENAI_BASE_URL
vercel env add OPENAI_MODEL
```

#### 使用 Railway（推荐）

```bash
# 安装 Railway CLI
npm install -g @railway/cli

# 登录
railway login

# 初始化项目
railway init

# 部署
railway up

# 配置环境变量
railway variables set OPENAI_API_KEY=sk-xxx
railway variables set OPENAI_BASE_URL=https://api.openai.com/v1
railway variables set OPENAI_MODEL=gpt-4
```

#### 使用 Docker

```dockerfile
# Dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3004
CMD ["node", "src/index.js"]
```

```bash
# 构建镜像
docker build -t meow-api .

# 运行容器
docker run -d -p 3004:3004 \
  -e OPENAI_API_KEY=sk-xxx \
  -e OPENAI_BASE_URL=https://api.openai.com/v1 \
  meow-api
```

### 方案 3: 更新桌面应用 API 地址

如果你部署了自己的服务器，修改配置：

```typescript
// meow-browser/src/config.ts
export const config = {
  api: {
    baseURL: 'https://your-api.railway.app'  // 你的 API 地址
  }
}
```

然后重新构建桌面应用：

```bash
npm run build:win
```

## 🔐 安全说明

### 用户侧

- ✅ **无需配置密钥** - 开箱即用
- ✅ **数据加密传输** - HTTPS 通信
- ✅ **隐私保护** - 不存储敏感信息

### 开发者侧

- 🔒 **API 密钥保护** - 仅在服务器端存储
- 🚦 **限流保护** - 防止滥用
- 📊 **用量监控** - 跟踪使用情况
- 🛡️ **内容过滤** - 防止恶意请求

## 💰 付费计划（可选）

### 免费版
- ✅ 每天 10 次 AI 对话
- ✅ 所有基础功能
- ✅ Codeforces 支持
- ✅ 代码自动捕获

### 专业版 ($9.99/月)
- ✨ 无限 AI 对话
- ✨ 优先使用 GPT-4
- ✨ 多平台支持（洛谷、AtCoder）
- ✨ 云端同步
- ✨ 赛后复盘
- ✨ 无广告

### 教育版（团队订阅，$49.99/月）
- 🏫 多用户管理
- 📊 教练仪表盘
- 📈 数据分析
- 👥 班级管理
- 🎓 定制训练计划

## 📱 API 端点说明

### POST /api/ai/chat

通用聊天接口

**请求**:
```json
{
  "messages": [
    {"role": "user", "content": "这道题怎么做？"},
    {"role": "assistant", "content": "让我先问你..."},
    {"role": "user", "content": "我想到用贪心"}
  ]
}
```

**响应**:
```json
{
  "message": "很好！贪心是正确的方向。你能说说为什么贪心策略在这里是最优的吗？",
  "usage": {
    "promptTokens": 150,
    "completionTokens": 80,
    "totalTokens": 230
  },
  "remaining": 8
}
```

### GET /api/ai/health

健康检查

**响应**:
```json
{
  "status": "ok",
  "service": "AI"
}
```

### GET /api/ai/quota

获取剩余额度

**响应**:
```json
{
  "remaining": 7,
  "limit": 10,
  "resetAt": 1730188800000
}
```

## ❓ 常见问题

### Q1: 为什么不让用户配置自己的 API Key？

**A**:
1. **用户体验** - 大多数用户不知道如何申请 OpenAI API Key
2. **成本控制** - 开发者可以批量采购，降低成本
3. **安全性** - 避免密钥泄露
4. **统一管理** - 可以监控和优化使用

### Q2: AI 服务会收费吗？

**A**:
- 免费版有每日限额（10次）
- 付费版无限制
- 开发者自己承担 OpenAI 费用

### Q3: 我可以自己部署服务器吗？

**A**: 可以！参见上面的"开发者部署指南"。

### Q4: 数据会被存储吗？

**A**:
- 对话历史仅在本地存储
- 服务器不保存用户消息
- 仅记录匿名使用统计

### Q5: 如果服务器挂了怎么办？

**A**:
- 应用会显示友好的错误提示
- 可以配置回退到本地模式（高级功能）
- 其他功能（代码编辑、浏览）不受影响

## 📊 使用统计（开发者）

后端会记录匿名统计数据：

```javascript
// 每日统计
{
  date: '2025-10-28',
  totalRequests: 1523,      // 总请求数
  totalTokens: 234567,      // 总 Token 使用
  activeUsers: 456,         // 活跃用户
  avgResponseTime: 1100,    // 平均响应时间(ms)
  peakHour: 14              // 高峰时段
}
```

可用于：
- 优化服务器资源
- 预测成本
- 改进用户体验

## 🔄 迁移指南

如果你之前配置了 `.env` 文件：

### 旧配置（需删除）
```bash
# .env（用户侧，❌ 不再需要）
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.openai.com/v1
```

### 新配置（开发者侧）
```bash
# packages/backend/.env（服务器侧，✅ 正确）
OPENAI_API_KEY=sk-开发者的密钥
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4
PORT=3004
```

## 📚 相关文档

- [架构更新说明](./ARCHITECTURE_UPDATE.md)
- [API 部署指南](./DEPLOYMENT_GUIDE.md)
- [商业化方案](./BUSINESS_MODEL.md)

---

**感谢使用 Meow Browser！** 🎉

如果有任何问题，欢迎提交 Issue 或联系我们。

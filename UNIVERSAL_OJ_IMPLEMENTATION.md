# 通用OJ平台集成实现文档

## 概述

本实现采用**通用的、基于AI和浏览器自动化**的方案，无需为每个OJ平台单独编写爬虫代码。系统能够自动识别任何OJ平台，检测用户登录状态，并在用户授权后自动爬取数据进行分析。

## 核心特性

### 1. AI驱动的平台识别
- **自动检测**: 使用大模型分析页面内容，判断是否为OJ平台
- **智能识别**: 识别平台名称（Codeforces、洛谷、LeetCode等）
- **登录检测**: 自动检测用户是否已登录并提取用户名

### 2. 通用数据爬取
- **浏览器自动化**: 基于Electron webview实现页面导航和数据提取
- **AI引导**: 由大模型分析页面结构，指导数据提取
- **代码获取**: 支持爬取用户每次提交的完整代码

### 3. 智能分析
- **用户画像**: 调用后端LLM服务生成能力画像
- **比赛复盘**: 分析比赛表现，生成改进建议
- **题目推荐**: 根据薄弱知识点推荐练习题

## 技术架构

```
┌─────────────────────────────────────────────┐
│           Meow Browser (Electron)           │
├─────────────────────────────────────────────┤
│  1. BrowserView-Universal.tsx               │
│     - 监控页面变化                           │
│     - 定期调用OJ检测                         │
│     - 管理授权对话框                         │
│                                             │
│  2. universal-oj-detector.ts                │
│     - detectOJWithAI(): AI判断是否为OJ      │
│     - 检测登录状态和用户名                   │
│     - 分析页面特征                           │
│                                             │
│  3. universal-scraper.ts                    │
│     - UniversalScraper类                    │
│     - 浏览器自动化导航                       │
│     - AI引导的数据提取                       │
│     - 爬取提交记录、比赛数据、代码           │
│                                             │
│  4. ai-client.ts                            │
│     - 与后端AI服务通信                       │
│     - 发送分析请求                           │
└─────────────────────────────────────────────┘
                    ↓
         ┌──────────────────────┐
         │  Backend API Server  │
         │  (packages/backend)  │
         ├──────────────────────┤
         │  - profile-analyzer  │
         │  - contest-analyzer  │
         │  - LLM分析服务       │
         └──────────────────────┘
```

## 核心文件说明

### 1. universal-oj-detector.ts
负责检测页面是否为OJ平台：

```typescript
// 主要函数
async function detectOJWithAI(
  url: string,
  pageTitle: string,
  pageHTML: string
): Promise<OJDetectionResult>

// 返回结果
interface OJDetectionResult {
  isOJ: boolean              // 是否为OJ平台
  platformName: string       // 平台名称（如"Codeforces"）
  confidence: number         // 置信度 0-1
  isLoggedIn: boolean        // 是否已登录
  username?: string          // 用户名
  features: {                // 平台特征
    hasSubmissions: boolean
    hasContests: boolean
    hasProblems: boolean
    hasProfile: boolean
  }
}
```

**检测流程**:
1. 提取页面URL、标题和HTML片段
2. 发送给大模型进行分析
3. 大模型判断是否为OJ平台，并识别具体平台
4. 提取登录用户名（如果已登录）

### 2. universal-scraper.ts
通用爬虫，使用浏览器自动化和AI引导：

```typescript
class UniversalScraper {
  // 开始爬取
  async scrape(
    platformName: string,
    username: string,
    navigationLinks: {
      submissionsLink?: string
      contestsLink?: string
      profileLink?: string
    }
  ): Promise<ScrapingResult>

  // 提取提交记录（AI分析页面）
  private async extractSubmissions(username: string): Promise<SubmissionData[]>

  // 提取比赛记录（AI分析页面）
  private async extractContests(username: string): Promise<ContestData[]>

  // 提取个人信息
  private async extractProfile(): Promise<ProfileData>
}
```

**爬取流程**:
1. **导航分析**: AI分析页面，找出提交记录、比赛等页面的链接
2. **自动导航**: 使用webview自动跳转到目标页面
3. **数据提取**: AI分析页面HTML，提取结构化数据
4. **代码获取**: 对于每个提交，进入详情页获取完整代码
5. **保存数据**: 存储到本地数据库

### 3. BrowserView-Universal.tsx
主浏览器视图，集成检测和爬取：

**主要功能**:
- **定期检测**: 每10秒检查一次当前页面是否为OJ平台
- **授权询问**: 检测到登录后，弹出授权对话框
- **数据爬取**: 用户授权后，启动通用爬虫
- **后端集成**: 爬取完成后，调用后端API进行分析

**关键代码片段**:
```typescript
// 定期检测OJ平台
const checkIfOJPlatform = async () => {
  const webview = document.getElementById('meow-webview')
  const url = webview.getURL()
  const html = await webview.executeJavaScript(`document.documentElement.outerHTML`)

  // AI检测
  const result = await detectOJWithAI(url, title, html)

  if (result.isOJ && result.isLoggedIn) {
    // 显示授权对话框
    setShowPermissionDialog(true)
  }
}

// 开始爬取
const startUniversalScraping = async (platformName, username) => {
  const webview = document.getElementById('meow-webview')
  const html = await webview.executeJavaScript(`document.documentElement.outerHTML`)

  // 获取导航结构
  const navigation = await getPageNavigation(html)

  // 创建爬虫并开始爬取
  const scraper = new UniversalScraper(webview, setScrapingProgress)
  const result = await scraper.scrape(platformName, username, navigation)

  // 保存到数据库
  await saveScrapeData(result)

  // 调用后端分析
  await triggerBackendAnalysis(platformName, username)
}
```

## 工作流程

### 用户视角的完整流程

1. **浏览OJ网站**
   - 用户在Meow Browser中访问任意OJ网站（如codeforces.com）
   - 用户正常登录账号

2. **自动检测**
   - Meow Browser自动检测页面
   - AI判断："这是Codeforces平台，用户已登录，用户名是xxx"

3. **授权询问**
   - 弹出友好的授权对话框
   - 说明将收集的数据：提交记录、比赛数据、代码等
   - 说明隐私保护：数据仅本地存储

4. **数据爬取**（用户授权后）
   - 显示爬取进度条
   - 自动导航到提交记录页面
   - AI提取所有提交数据
   - 自动导航到比赛页面
   - AI提取比赛参与记录
   - 对每个提交，获取完整代码

5. **AI分析**
   - 数据传输到后端
   - LLM生成用户画像：
     - 知识点掌握情况
     - 常见错误模式
     - 学习特征
   - LLM生成比赛复盘
   - 推荐练习题目

6. **查看结果**
   - 用户打开Meow主页
   - 查看能力画像
   - 查看推荐题目
   - 查看比赛复盘

## 数据流转

```
用户访问OJ → AI检测平台 → 检测登录 → 询问授权
                                        ↓
                            用户授权 → 启动爬虫
                                        ↓
                    AI分析页面结构 → 自动导航 → AI提取数据
                                        ↓
                            保存到本地数据库（SQLite）
                                        ↓
                    调用后端API（HTTP POST）→ 后端LLM分析
                                        ↓
                        生成用户画像 → 保存到数据库
                                        ↓
                            主页展示分析结果
```

## 优势

### 1. 通用性
- ✅ 支持任意OJ平台，无需单独适配
- ✅ 即使是小众平台也能识别
- ✅ 平台更新不会导致爬虫失效

### 2. 智能性
- ✅ AI理解页面结构，比CSS选择器更鲁棒
- ✅ 能处理动态加载的内容
- ✅ 自动适应不同页面布局

### 3. 用户体验
- ✅ 一次授权，自动爬取
- ✅ 友好的进度提示
- ✅ 隐私保护（本地存储）

### 4. 可扩展性
- ✅ 易于添加新的分析维度
- ✅ 可以支持更多数据源
- ✅ 后端分析独立升级

## 使用方法

### 用户使用

1. **启动Meow Browser**
   ```bash
   cd meow-browser
   npm run dev
   ```

2. **访问任意OJ网站并登录**
   - 例如：https://codeforces.com
   - 正常登录你的账号

3. **等待自动检测**
   - 浏览器会在3-10秒内检测到OJ平台
   - 自动弹出授权对话框

4. **授权并爬取**
   - 点击"开始分析"按钮
   - 等待爬取完成（可能需要几分钟）

5. **查看结果**
   - 点击"主页"按钮
   - 查看"能力画像"标签页

### 开发者集成

1. **替换现有BrowserView**
   ```typescript
   // src/App.tsx 或 主入口
   import BrowserViewUniversal from './components/Browser/BrowserView-Universal'

   function App() {
     return <BrowserViewUniversal />
   }
   ```

2. **配置AI服务**
   ```typescript
   // src/config.ts
   export const config = {
     api: {
       baseURL: 'http://localhost:3005',  // 后端API地址
       timeout: 30000
     }
   }
   ```

3. **确保后端运行**
   ```bash
   cd packages/backend
   npm start
   ```

## 注意事项

### 1. AI调用成本
- 每次检测需要调用大模型
- 建议使用较小的模型（如gpt-3.5-turbo）进行检测
- 使用较大的模型（如gpt-4）进行数据分析

### 2. 爬取速度
- AI提取比传统选择器慢
- 需要多次API调用
- 建议显示详细进度

### 3. 准确性
- AI可能误判或提取错误
- 建议添加数据验证
- 对关键数据进行人工抽查

### 4. 隐私保护
- 明确告知用户收集的数据
- 数据仅本地存储
- 不上传到任何服务器（除了分析API）

## 后续优化方向

1. **缓存机制**
   - 缓存已识别的OJ平台
   - 减少重复的AI调用

2. **增量更新**
   - 只爬取新的提交记录
   - 避免重复爬取历史数据

3. **并行爬取**
   - 同时爬取多个页面
   - 加快数据收集速度

4. **错误恢复**
   - 爬取失败时自动重试
   - 保存中间状态

5. **用户反馈**
   - 允许用户修正错误识别
   - 人工标注训练数据

## 文件清单

新增文件：
- `src/services/universal-oj-detector.ts` - 通用OJ检测器
- `src/services/universal-scraper.ts` - 通用爬虫
- `src/components/Browser/BrowserView-Universal.tsx` - 集成的浏览器视图
- `src/components/Browser/HomePage-Enhanced.tsx` - 增强的主页（显示分析结果）
- `src/services/login-detector-enhanced.ts` - 增强的登录检测

保留的现有文件（可选使用）：
- `src/services/oj-detector.ts` - 原有的平台检测（作为备用）
- `src/services/scraping-manager.ts` - 爬取管理器（可复用）
- `src/components/Dialogs/ScrapingPermissionDialog.tsx` - 授权对话框
- `src/components/Dialogs/ScrapingProgressDialog.tsx` - 进度对话框

## 测试建议

1. **测试不同平台**
   - Codeforces
   - 洛谷
   - LeetCode
   - AtCoder
   - 牛客

2. **测试边缘情况**
   - 未登录状态
   - 空提交记录
   - 网络错误
   - AI服务不可用

3. **性能测试**
   - 大量提交记录（>1000条）
   - 多个比赛
   - 长时间运行

4. **准确性测试**
   - 对比爬取的数据与实际数据
   - 检查代码完整性
   - 验证分析结果

## 总结

这个实现方案通过AI和浏览器自动化，实现了**真正通用的OJ平台集成**。用户只需正常使用浏览器，系统会自动识别、询问授权、爬取分析，整个过程完全自动化。

相比为每个平台单独写爬虫，这个方案：
- ✅ 开发成本低
- ✅ 维护成本低
- ✅ 扩展性强
- ✅ 用户体验好

唯一的trade-off是需要调用大模型API，但考虑到通用性和便利性，这是值得的。

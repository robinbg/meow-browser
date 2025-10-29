# Meow Browser 完整安装与使用指南

## 前置条件

Meow Browser 需要配合后端服务器运行才能使用 AI 功能。

### 必须运行的服务

**后端服务器**（必需）
- 位置：`packages/backend`
- 端口：3005
- 作用：提供 AI 分析、OJ 检测等功能

## 安装步骤

### 第 1 步：启动后端服务器

在安装和使用 Meow Browser 之前，必须先启动后端服务器：

```bash
# 方法 1: 使用启动脚本
cd H:\meow-agent
.\start-backend.bat

# 方法 2: 手动启动
cd H:\meow-agent\packages\backend
npm start
```

**确认后端运行成功**：
- 看到 `🐱 Meow Agent Backend running on port 3005` 消息
- 打开浏览器访问 http://localhost:3005/health 应该返回 `{"status":"ok"}`

### 第 2 步：安装 Meow Browser

1. 确保后端服务器正在运行（见第 1 步）

2. 运行安装程序：
   ```
   meow-browser\release\Meow Browser Setup 0.1.0.exe
   ```

3. 按照安装向导完成安装

4. 启动 Meow Browser

## 使用说明

### 基本浏览功能

1. **打开网页**
   - 在地址栏输入任意网址
   - 按 Enter 键访问
   - 示例：`https://www.google.com`

2. **多标签页**
   - 点击 "+" 按钮创建新标签页
   - 点击标签页切换
   - 点击 "×" 关闭标签页

3. **返回主页**
   - 在地址栏输入 `meow://home`

### OJ 网站集成功能

这是 Meow Browser 的核心功能 - 自动检测和分析 OJ 平台。

#### 工作流程

1. **访问任意 OJ 网站**
   支持的网站示例：
   - Codeforces: https://codeforces.com
   - Luogu: https://www.luogu.com.cn
   - AtCoder: https://atcoder.jp
   - LeetCode: https://leetcode.cn
   - 以及任何其他 OJ 网站！

2. **登录您的账号**
   - 使用您的用户名和密码登录
   - 确保登录成功（能看到个人主页）

3. **等待自动检测（3-10 秒）**
   - Meow Browser 会使用 AI 自动检测您是否登录了 OJ 网站
   - 检测过程完全自动，无需手动操作

4. **授权数据爬取**
   - 检测到 OJ 登录后，会弹出授权对话框
   - 对话框显示：
     - 检测到的平台名称
     - 您的用户名
     - 将要爬取的数据类型
   - 点击"授权"开始爬取数据
   - 点击"拒绝"则不爬取

5. **数据爬取过程**
   爬取进度会实时显示：
   - ✓ 正在分析网站结构...
   - ✓ 正在获取提交记录...
   - ✓ 正在获取提交代码...
   - ✓ 正在获取比赛数据...
   - ✓ 正在保存数据到本地...
   - ✓ 完成！

6. **查看分析结果**
   - 返回主页（地址栏输入 `meow://home`）
   - 主页会显示：
     - 📊 用户能力画像
     - ✅ 已掌握的知识点
     - ⚠️ 薄弱的知识点
     - 💡 推荐练习的题目
     - 🏆 比赛历史和分析

### AI 功能说明

所有 AI 功能都需要后端服务器运行才能使用：

1. **OJ 平台检测**
   - 使用 AI 分析页面内容
   - 自动识别是否为 OJ 网站
   - 提取用户名和登录状态

2. **通用数据爬取**
   - 使用 AI 理解页面结构
   - 无需为每个平台编写专门的爬虫
   - 自动适应不同的 OJ 布局

3. **用户画像分析**
   - 分析提交记录
   - 识别知识点掌握情况
   - 生成能力评估报告

4. **比赛复盘**
   - 分析比赛表现
   - 发现问题和改进点
   - 提供训练建议

## 技术架构

```
┌─────────────────┐
│  Meow Browser   │  (Electron 应用)
│  Port: 5173     │
└────────┬────────┘
         │ HTTP API
         ↓
┌─────────────────┐
│  Backend Server │  (Node.js + Express)
│  Port: 3005     │
└────────┬────────┘
         │ OpenAI API
         ↓
┌─────────────────┐
│  AI Service     │  (DeepSeek-V3.1-Terminus)
│  SiliconFlow    │  via https://api.siliconflow.cn
└─────────────────┘
```

## 故障排除

### 问题 1: 网页无法打开

**症状**：地址栏输入网址后，页面空白或无法加载

**解决方案**：
- 本版本已修复 webview 权限问题
- 如果仍然无法打开，请重新安装最新版本

### 问题 2: OJ 检测失败

**症状**：登录 OJ 网站后，长时间没有弹出授权对话框

**可能原因**：
1. 后端服务器未运行
2. 后端服务器端口被占用
3. AI API 配额用尽

**解决方案**：
1. 检查后端是否运行：
   ```bash
   curl http://localhost:3005/health
   ```
   应该返回 `{"status":"ok"}`

2. 查看后端日志是否有错误

3. 检查开发者工具控制台（F12）的错误信息

### 问题 3: API 连接错误

**症状**：控制台显示 `POST https://api.meowbrowser.com/api/ai/chat net::ERR_CONNECTION_CLOSED`

**原因**：这是旧版本的问题，尝试连接到不存在的远程服务器

**解决方案**：
- 重新安装最新版本（时间戳：23:43 或更晚）
- 最新版本已配置为使用本地后端 `http://localhost:3005`

### 问题 4: 后端服务器启动失败

**症状**：运行 `npm start` 后报错

**解决方案**：
1. 检查 `.env` 文件是否存在并包含正确的 API 配置：
   ```
   PORT=3005
   OPENAI_API_KEY=your_key_here
   OPENAI_BASE_URL=https://api.siliconflow.cn/v1
   OPENAI_MODEL=deepseek-ai/DeepSeek-V3.1-Terminus
   ```

2. 检查端口 3005 是否被占用：
   ```bash
   netstat -ano | findstr :3005
   ```

3. 重新安装依赖：
   ```bash
   cd packages/backend
   npm install
   ```

## 版本信息

**当前版本**: 0.1.0
**构建时间**: 2025-10-28 23:43
**修复内容**:
- ✅ Webview 权限配置
- ✅ API URL 配置（使用本地后端）
- ✅ TypeScript 编译错误
- ✅ 通用 OJ 检测和爬取

## 重要提醒

⚠️ **使用 Meow Browser 前必须启动后端服务器！**

启动顺序：
1. 先启动后端服务器（`cd packages/backend && npm start`）
2. 再启动 Meow Browser

如果先启动 Meow Browser，OJ 检测功能将无法工作。

## 数据存储

- **本地数据库**: `meow-browser/src/data/meow.db` (SQLite)
  - 提交记录
  - 比赛数据
  - 用户画像

- **后端数据库**: `packages/backend/database.sqlite` (PostgreSQL 配置)
  - 用户信息
  - 分析结果
  - API 调用记录

## 隐私说明

- 所有数据存储在本地
- 仅在您授权后才会爬取数据
- 代码提交内容不会上传到任何远程服务器
- AI 分析通过自建后端服务器进行，不直接发送到第三方

## 反馈与支持

如果遇到问题：
1. 查看开发者工具控制台（F12）
2. 查看后端服务器日志
3. 截图错误信息
4. 提供复现步骤

## 下一步开发计划

- [ ] 支持更多 OJ 平台的特殊功能
- [ ] 添加题目推荐算法
- [ ] 实现学习路径规划
- [ ] 添加代码质量评估
- [ ] 支持团队协作功能

# 🐱 Meow Browser - 在 Windows 上开始开发

> **重要提示**: 如果你在 WSL 环境中遇到问题，强烈建议切换到 Windows 本地环境进行开发。

## 📖 文档导航

### 🚀 快速开始
- **[Windows 开发指南](./WINDOWS_DEV_GUIDE.md)** ⭐ **从这里开始**
  - 环境要求和安装
  - 开发模式启动
  - 项目结构说明
  - 开发工作流

### 📋 参考文档
- **[快速参考卡片](./QUICK_REFERENCE.md)** - 常用命令速查
- **[问题排查指南](./TROUBLESHOOTING.md)** - 遇到问题时查阅
- **[当前状态总结](./CURRENT_STATUS.md)** - 项目进度和待办事项
- **[构建说明](./BUILD_INSTRUCTIONS.md)** - 生产环境构建

## ⚡ 30 秒快速启动

### 方法 1: 使用启动脚本（推荐新手）

1. 打开 Windows 资源管理器
2. 导航到 `H:\meow-agent\meow-browser`
3. 双击 `start-dev.bat`

脚本会自动：
- ✅ 检查 Node.js 是否安装
- ✅ 安装依赖（如果需要）
- ✅ 启动开发服务器
- ✅ 打开 Electron 窗口

### 方法 2: 使用命令行（推荐有经验的开发者）

打开 PowerShell 或 CMD：

```powershell
# 进入项目目录
cd H:\meow-agent\meow-browser

# 安装依赖（首次运行需要）
npm install

# 启动开发模式
npm run dev
```

## 📝 开发前检查清单

在开始开发前，确保：

- [ ] ✅ Node.js 已安装（v18 或更高版本）
  ```powershell
  node --version  # 应该显示 v18.x.x 或更高
  ```

- [ ] ✅ 项目依赖已安装
  ```powershell
  # 在项目目录运行
  npm install
  ```

- [ ] ✅ 能成功启动开发服务器
  ```powershell
  npm run dev
  # 应该看到 Electron 窗口打开
  ```

- [ ] ✅ DevTools 能正常打开
  ```
  在 Electron 窗口中按 F12 或 Ctrl+Shift+I
  ```

## 🎯 现在可以做什么

开发环境配置完成后，你可以：

### 1. 测试现有功能 ✅

- **浏览器功能**
  - 打开 Codeforces、Luogu 等网站
  - 测试多标签页
  - 测试地址栏导航

- **登录检测**
  - 在 OJ 网站上登录
  - 观察权限请求对话框
  - 测试数据爬取

- **AI 功能**
  - 打开 IDE 标签页
  - 测试 AI 辅导功能
  - 测试代码审查

### 2. 开始开发新功能 🚀

选择一个待完成的功能开始：

#### 选项 A: 完成 Luogu 爬虫（中等难度）
```typescript
// 文件: src/services/scrapers/luogu.ts
// 参考: src/services/scrapers/codeforces.ts
```

#### 选项 B: 完成用户画像分析（中等难度）
```typescript
// 文件: src/services/profile-analyzer.ts
// 需要: 数据库查询和统计分析
```

#### 选项 C: 完善主页 UI（简单）
```typescript
// 文件: src/components/HomePage/
// 需要: React 组件和 Tailwind CSS
```

### 3. 修复已知问题 🐛

查看 [CURRENT_STATUS.md](./CURRENT_STATUS.md) 中的"已知问题"部分。

## 🆘 遇到问题？

### 常见问题快速解决

#### 问题 1: npm install 失败
```powershell
# 清理并重试
rmdir /s /q node_modules
del package-lock.json
npm install
```

#### 问题 2: 端口被占用
```powershell
# 查找并关闭占用端口的进程
netstat -ano | findstr :5173
taskkill /PID <进程ID> /F
```

#### 问题 3: Electron 窗口空白
```powershell
# 清理缓存重启
rmdir /s /q node_modules\.vite
rmdir /s /q dist
rmdir /s /q dist-electron
npm run dev
```

### 查看详细解决方案

📖 阅读 [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) 获取完整的问题排查指南。

## 📚 学习资源

### 项目相关
- [Electron 官方文档](https://www.electronjs.org/docs)
- [React 官方文档](https://react.dev/)
- [Vite 官方文档](https://vitejs.dev/)
- [Tailwind CSS 文档](https://tailwindcss.com/docs)

### TypeScript
- [TypeScript 手册](https://www.typescriptlang.org/docs/)
- [TypeScript 类型挑战](https://github.com/type-challenges/type-challenges)

### OJ API 文档
- [Codeforces API](https://codeforces.com/apiHelp)
- [LeetCode API](https://leetcode.com/discuss/general-discussion/1297705/leetcode-api-guide)

## 💡 开发提示

### 调试技巧
1. **使用 Console 日志**
   ```typescript
   console.log('[YourFeature]', data)
   ```

2. **使用 React DevTools**
   - F12 打开 DevTools
   - 切换到 Components 标签

3. **查看网络请求**
   - F12 → Network 标签
   - 查看 API 调用和响应

### 代码风格
- 使用 TypeScript 严格模式
- 遵循 ESLint 规则
- 使用 Prettier 格式化代码

### Git 工作流
```powershell
# 创建新分支
git checkout -b feature/your-feature-name

# 提交更改
git add .
git commit -m "feat: your feature description"

# 推送到远程
git push origin feature/your-feature-name
```

## 🎉 成功启动后

当你成功启动开发模式后，你应该能看到：

1. ✅ 终端显示 "VITE ready in xxx ms"
2. ✅ Electron 窗口打开
3. ✅ 显示 Meow Browser 主页
4. ✅ DevTools 自动打开
5. ✅ 可以导航到外部网站

## 📞 获取帮助

如果以上文档无法解决你的问题：

1. 📖 查看 [WINDOWS_DEV_GUIDE.md](./WINDOWS_DEV_GUIDE.md) 获取详细说明
2. 📖 查看 [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) 查找解决方案
3. 💬 在开发群中询问
4. 🐛 提交 GitHub Issue（附上详细的错误信息）

## 🚀 下一步

1. ✅ 阅读 [WINDOWS_DEV_GUIDE.md](./WINDOWS_DEV_GUIDE.md)
2. ✅ 启动开发模式：`npm run dev`
3. ✅ 熟悉项目结构
4. ✅ 查看 [CURRENT_STATUS.md](./CURRENT_STATUS.md) 了解项目进度
5. ✅ 选择一个功能开始开发

---

**现在就开始吧！** 🎯

```powershell
cd H:\meow-agent\meow-browser
npm run dev
```

Happy Coding! 🐱✨

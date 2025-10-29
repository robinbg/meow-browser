# Meow Browser - 问题排查指南

## 常见问题和解决方案

### 1. 无法启动开发服务器

#### 症状
```
Error: Cannot find module 'xxx'
```

#### 解决方案
```powershell
# 删除 node_modules 并重新安装
rmdir /s /q node_modules
del package-lock.json
npm install
```

---

### 2. 端口被占用

#### 症状
```
Error: listen EADDRINUSE: address already in use :::5173
```

#### 解决方案
```powershell
# 方法 1: 查找并关闭占用端口的进程
netstat -ano | findstr :5173
taskkill /PID <进程ID> /F

# 方法 2: 修改端口
# 编辑 vite.config.ts，修改 server.port
```

---

### 3. Electron 窗口空白

#### 症状
- Electron 窗口打开但显示空白
- 没有任何内容

#### 检查步骤

1. **检查 DevTools Console**
   - 按 F12 或 Ctrl+Shift+I 打开 DevTools
   - 查看 Console 中的错误信息

2. **检查 Vite 开发服务器**
   - 在浏览器中访问 http://localhost:5173
   - 如果能打开说明 Vite 服务正常
   - 如果不能打开，检查终端中的错误

3. **检查主进程日志**
   - 查看启动终端中的输出
   - 搜索 `[Main]` 开头的日志

#### 可能的原因和解决方案

**原因 1: Vite 服务器未启动**
```powershell
# 重启开发服务器
npm run dev
```

**原因 2: VITE_DEV_SERVER_URL 环境变量未设置**
```powershell
# 检查 electron-main/main.ts 中的日志
# 应该看到 "Loading URL: http://localhost:5173"
```

**原因 3: 代码错误**
```powershell
# 检查 TypeScript 编译错误
npx tsc --noEmit
```

---

### 4. 热更新不工作

#### 症状
- 修改代码后页面不自动刷新
- 需要手动刷新才能看到更改

#### 解决方案

1. **确认开发服务器正在运行**
   ```powershell
   # 终端应该显示 "VITE ready in xxx ms"
   ```

2. **检查文件是否在 src/ 目录下**
   - 只有 src/ 目录下的文件支持 HMR
   - electron-main/ 目录的修改需要重启应用

3. **清除缓存**
   ```powershell
   # 删除 .vite 缓存目录
   rmdir /s /q node_modules\.vite
   npm run dev
   ```

---

### 5. 数据库错误

#### 症状
```
Error: Database query failed
```

#### 解决方案

1. **检查数据库文件权限**
   ```powershell
   # 数据库文件位置（通常在用户数据目录）
   # Windows: %APPDATA%\meow-browser\meow-browser.db
   ```

2. **重置数据库**
   ```powershell
   # 删除数据库文件（会丢失所有数据）
   del "%APPDATA%\meow-browser\meow-browser.db"
   ```

3. **检查 SQLite 安装**
   ```powershell
   # 重新安装 better-sqlite3
   npm rebuild better-sqlite3
   ```

---

### 6. AI 功能不可用

#### 症状
- AI 对话无响应
- 提示 "无法连接到服务器"

#### 解决方案

1. **检查后端服务是否启动**
   ```powershell
   # 在另一个终端启动后端
   cd H:\meow-agent\packages\backend
   npm start
   ```

2. **检查后端地址配置**
   - 查看 `src/config.ts` 中的 `api.baseURL`
   - 默认应该是 `http://localhost:3001`

3. **测试后端连接**
   - 在浏览器访问 http://localhost:3001/health
   - 应该返回 `{"status":"ok"}`

---

### 7. Webview 无法加载外部网站

#### 症状
- 点击地址栏导航后无反应
- Webview 显示空白

#### 解决方案

1. **检查 webviewTag 配置**
   ```typescript
   // electron-main/main.ts
   webPreferences: {
     webviewTag: true,  // 必须设置为 true
   }
   ```

2. **检查 CSP 设置**
   ```typescript
   // 应该允许所有源
   'Content-Security-Policy': ["default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;"]
   ```

3. **检查网络连接**
   - 确认能访问目标网站
   - 检查防火墙设置

---

### 8. 构建失败

#### 症状
```
npm run build:win
# 构建过程中报错
```

#### 解决方案

1. **清理构建缓存**
   ```powershell
   rmdir /s /q dist
   rmdir /s /q dist-electron
   rmdir /s /q release
   ```

2. **检查 TypeScript 错误**
   ```powershell
   npx tsc --noEmit
   ```

3. **重新安装依赖**
   ```powershell
   rmdir /s /q node_modules
   npm install
   ```

---

### 9. 登录检测不工作

#### 症状
- 在 OJ 网站登录后没有弹出权限对话框

#### 调试步骤

1. **检查 DevTools Console**
   - 应该看到 `[Meow] Codeforces login detector started`
   - 登录后应该看到 `[Meow] User is logged in: xxx`

2. **检查登录检测代码**
   ```typescript
   // src/components/Browser/BrowserView.tsx
   // 确认 injectLoginDetector 函数被调用
   ```

3. **检查 IPC 通信**
   ```typescript
   // 应该能看到 'login-detected' 事件
   webview.addEventListener('ipc-message', (event) => {
     console.log('IPC message:', event.channel, event.args)
   })
   ```

---

### 10. Monaco Editor 不显示

#### 症状
- IDE 标签页打开但编辑器区域空白

#### 解决方案

1. **检查 Monaco 加载**
   ```typescript
   // 在 Console 中检查
   console.log(window.monaco)
   // 应该显示 monaco 对象
   ```

2. **清理缓存重新加载**
   ```powershell
   # 清理 node_modules/.vite
   rmdir /s /q node_modules\.vite
   npm run dev
   ```

---

## 调试技巧

### 启用详细日志

在 `electron-main/main.ts` 中添加：

```typescript
// 启用 Chromium 日志
app.commandLine.appendSwitch('enable-logging')
app.commandLine.appendSwitch('v', '1')
```

### 查看 Electron 内部日志

```powershell
# 设置环境变量启用详细日志
$env:ELECTRON_ENABLE_LOGGING = 1
npm run dev
```

### 使用 Chrome DevTools

1. 打开 Electron 应用
2. 按 F12 打开 DevTools
3. 查看 Console, Network, Sources 等标签页

### 检查内存使用

在 DevTools Console 中：
```javascript
console.log(performance.memory)
```

---

## 报告 Bug

如果以上方法都无法解决问题，请提供以下信息：

1. **环境信息**
   ```powershell
   node --version
   npm --version
   ```

2. **完整的错误信息**
   - 终端输出
   - DevTools Console 输出

3. **重现步骤**
   - 详细描述如何触发问题

4. **日志文件**
   - Electron 日志（如果有）
   - 后端日志（如果相关）

---

## 获取帮助

- 📖 查看 [WINDOWS_DEV_GUIDE.md](./WINDOWS_DEV_GUIDE.md)
- 📖 查看 [README.md](./README.md)
- 💬 在开发群中询问
- 🐛 提交 GitHub Issue

---

**提示**: 大部分问题可以通过重新安装依赖和清理缓存解决！

```powershell
# 万能解决方案（会删除所有依赖）
rmdir /s /q node_modules
rmdir /s /q dist
rmdir /s /q dist-electron
del package-lock.json
npm install
npm run dev
```

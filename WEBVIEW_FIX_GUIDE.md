# Webview 修复指南

## 问题
Meow Browser 无法打开网页。

## 原因
Webview 缺少必要的权限配置，导致无法加载外部网页内容。

## 修复内容

### 1. 修改了 `electron-main/main.ts`
- 为 `persist:meow` partition 配置了单独的 session
- 添加了 webview 的权限处理器 (setPermissionRequestHandler)
- 调整了 CSP (Content Security Policy) 配置
- 确保在创建窗口之前就配置好所有权限

### 2. 修复了 TypeScript 错误
- 修复了 `codeforces-scraper-enhanced.ts` 中的正则表达式语法错误

## 如何应用修复

### 方法 1: 重新构建安装包（推荐）

1. **关闭所有正在运行的 Meow Browser 实例**
   - 检查任务管理器，确保没有 "Meow Browser.exe" 进程在运行
   - 如果有，请手动结束进程

2. **重新构建**
   ```bash
   cd meow-browser
   npm run build:win:installer
   ```

3. **安装新版本**
   - 运行生成的 `release\Meow Browser Setup 0.1.0.exe`
   - 安装完成后启动 Meow Browser

4. **测试**
   - 在地址栏输入任意网址（如 https://www.google.com）
   - 检查是否能正常打开网页
   - 尝试访问 Codeforces 或 Luogu 等 OJ 网站

### 方法 2: 开发模式测试

如果不想重新安装，可以先在开发模式下测试修复：

```bash
cd meow-browser
npm run electron:dev
```

这会以开发模式启动浏览器，包含所有最新的修复。

## 修复的技术细节

### 添加的权限配置
```typescript
// Enable webview permissions for the persist:meow partition
const meowSession = session.fromPartition('persist:meow')
meowSession.webRequest.onHeadersReceived((details, callback) => {
  callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': ["default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;"]
    }
  })
})

// Set webview permission handler
meowSession.setPermissionRequestHandler((webContents, permission, callback) => {
  callback(true) // Grant all permissions for webviews
})
```

### 为什么需要这个修复

Electron 的 webview 默认是沙箱化的，需要明确授予权限才能：
- 加载外部网站内容
- 执行 JavaScript
- 访问存储（cookies, localStorage）
- 执行网络请求

这个修复确保了 webview 有足够的权限来：
1. 加载任意 OJ 网站
2. 执行 AI 检测脚本
3. 抓取页面数据
4. 保持登录状态

## 如果仍然无法打开网页

如果应用修复后仍然无法打开网页，请：

1. 打开开发者工具（应该会自动打开）
2. 查看控制台是否有错误信息
3. 尝试在地址栏输入不同的网址
4. 检查网络连接是否正常

## 后续步骤

修复完成后，您可以：
1. 访问任意 OJ 网站并登录
2. 系统会自动检测您是否登录了 OJ 平台
3. 询问您是否授权爬取数据
4. 爬取并分析您的提交记录和比赛数据

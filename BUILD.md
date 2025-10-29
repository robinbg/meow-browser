# Meow Browser 打包指南

## 🎯 打包 Windows 安装程序

### 前置要求

- Node.js >= 18
- npm >= 9
- Windows 系统（或使用 CI/CD）

### 快速打包

```bash
cd meow-browser
npm install
npm run build:win
```

打包完成后，安装程序位于 `release/` 目录：
- `Meow Browser Setup 0.1.0.exe` - 安装程序

### 完整构建流程

#### 1. 安装依赖

```bash
npm install
```

如果 `better-sqlite3` 安装失败，尝试：

```bash
npm install --build-from-source better-sqlite3
```

#### 2. 构建前端

```bash
npm run dev  # 测试前端是否正常
```

确认无错误后停止（Ctrl+C）。

#### 3. 执行打包

```bash
npm run build:win
```

**打包过程**：
1. TypeScript 编译
2. Vite 构建前端（生成 `dist/`）
3. Electron 主进程编译（生成 `dist-electron/`）
4. electron-builder 打包（生成 `release/`）

**预计时间**：3-10 分钟（首次打包需下载依赖）

#### 4. 查看输出

```bash
ls release/
```

应该看到：
- `Meow Browser Setup 0.1.0.exe` - NSIS 安装程序（~150MB）
- `win-unpacked/` - 未打包的文件（用于调试）

## 🔧 自定义打包配置

编辑 `package.json` 中的 `build` 字段：

### 修改应用信息

```json
{
  "build": {
    "appId": "com.yourcompany.meowbrowser",
    "productName": "My Custom Browser",
    "version": "1.0.0"
  }
}
```

### 添加应用图标

1. 准备图标文件：
   - Windows: `build/icon.ico` (256x256)
   - macOS: `build/icon.icns`
   - Linux: `build/icon.png` (512x512)

2. 修改 `package.json`：

```json
{
  "build": {
    "win": {
      "icon": "build/icon.ico"
    }
  }
}
```

### 修改安装程序选项

```json
{
  "build": {
    "nsis": {
      "oneClick": true,              // 单击安装（默认是 false）
      "perMachine": true,             // 为所有用户安装
      "allowElevation": true,         // 允许提升权限
      "installerIcon": "build/installer.ico",
      "uninstallerIcon": "build/uninstaller.ico"
    }
  }
}
```

## 📦 打包其他平台

### macOS

需要在 macOS 系统上执行：

```bash
npm run build
```

生成 `release/Meow Browser-0.1.0.dmg`

### Linux

```bash
npm run build
```

生成 `release/Meow Browser-0.1.0.AppImage`

### 多平台打包

在 Windows 上可以打包 Linux 版本：

```bash
npm install electron-builder
npx electron-builder --linux --x64
```

**注意**: 在 Windows 上无法打包 macOS 版本（需要 macOS 系统和开发者证书）。

## 🐛 常见问题

### 问题 1: `better-sqlite3` 编译失败

**解决方案**:

```bash
# 方案 1: 重新构建
npm rebuild better-sqlite3 --build-from-source

# 方案 2: 清理后重装
rm -rf node_modules
npm install
```

### 问题 2: 打包体积过大（>200MB）

**原因**: Electron 内置了完整的 Chromium 浏览器。

**优化方案**:
1. 使用 `asar` 压缩（electron-builder 默认启用）
2. 排除不需要的文件：

```json
{
  "build": {
    "files": [
      "!**/*.map",
      "!**/node_modules/.cache"
    ]
  }
}
```

### 问题 3: 安装后无法启动

**排查步骤**:
1. 检查是否安装了所有依赖
2. 查看应用日志：`%APPDATA%/meow-browser/logs/`
3. 使用未打包版本测试：`npm run electron:dev`

### 问题 4: Windows Defender 报毒

**原因**: 未签名的 Electron 应用可能被误报。

**解决方案**:
- 向 Windows Defender 添加例外
- 购买代码签名证书并签名应用

### 问题 5: 打包后缺少文件

**检查 `package.json` 的 `files` 配置**:

```json
{
  "build": {
    "files": [
      "dist/**/*",
      "dist-electron/**/*",
      "package.json"
    ],
    "extraResources": [
      {
        "from": "src/data",
        "to": "data"
      }
    ]
  }
}
```

## 🚀 CI/CD 自动构建

### GitHub Actions

创建 `.github/workflows/build.yml`：

```yaml
name: Build

on:
  push:
    tags:
      - 'v*'

jobs:
  build-windows:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - run: npm run build:win
      - uses: actions/upload-artifact@v3
        with:
          name: windows-installer
          path: release/*.exe
```

## 📝 发布检查清单

发布前确认：

- [ ] 更新 `package.json` 中的版本号
- [ ] 更新 `README.md` 中的功能列表
- [ ] 测试安装程序能否正常安装
- [ ] 测试应用所有核心功能
- [ ] 编写更新日志（CHANGELOG.md）
- [ ] 创建 Git 标签：`git tag v0.1.0`
- [ ] 上传到 GitHub Releases

## 🔐 代码签名（可选）

为了避免 Windows SmartScreen 警告，建议签名：

### 获取证书

1. 购买代码签名证书（如 DigiCert、Sectigo）
2. 安装证书到系统

### 配置签名

```json
{
  "build": {
    "win": {
      "certificateFile": "path/to/cert.pfx",
      "certificatePassword": "your-password",
      "signingHashAlgorithms": ["sha256"],
      "sign": "./custom-sign.js"
    }
  }
}
```

**注意**: 不要将证书文件提交到 Git！

## 📊 打包大小优化

| 方法 | 效果 | 难度 |
|------|------|------|
| 启用 asar 压缩 | -20% | 简单 |
| 移除 source maps | -10% | 简单 |
| Tree shaking | -5% | 中等 |
| 使用 Electron Forge | -15% | 复杂 |

当前打包大小：~150MB（包含 Chromium）

## 🎁 分发

### 直接分发

将 `.exe` 文件上传到：
- GitHub Releases
- 自己的服务器
- 云存储（Google Drive、百度网盘等）

### 自动更新（未来）

使用 `electron-updater`：
1. 配置更新服务器
2. 生成 `latest.yml` 更新清单
3. 应用启动时检查更新

## 💡 提示

- 打包前先在开发模式测试所有功能
- 首次打包会下载 Electron 二进制（~100MB），后续更快
- 使用 `--dir` 参数可以快速生成未打包版本测试：
  ```bash
  npx electron-builder --win --dir
  ```
- 查看详细日志：
  ```bash
  DEBUG=electron-builder npm run build:win
  ```

---

**祝打包顺利！** 🎉

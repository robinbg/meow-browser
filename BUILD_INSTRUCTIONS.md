# Meow Browser 构建说明

## 📦 构建选项

### 1. 未打包版本（推荐用于开发/测试）

```bash
npm run build:win
```

**输出**: `release/win-unpacked/Meow Browser.exe`
- **优点**: 构建快速（不需要签名和打包）
- **大小**: ~285 MB
- **用途**: 开发测试、直接运行

**使用方法**:
```bash
cd release/win-unpacked
./Meow\ Browser.exe
```

### 2. NSIS 安装程序（推荐用于分发）

```bash
npm run build:win:installer
```

**输出**: `release/Meow Browser Setup 0.1.0.exe`
- **优点**: 专业的安装体验
- **大小**: ~110 MB
- **功能**:
  - 开始菜单快捷方式
  - 桌面快捷方式
  - 卸载程序
  - 自定义安装路径

**注意**: 在 WSL/Linux 环境下构建 Windows 安装程序会跳过签名步骤。

### 3. 便携版（绿色版）

```bash
npm run build:win:portable
```

**输出**: `release/Meow Browser 0.1.0.exe`（单文件）
- **优点**: 真正的便携，可放U盘
- **大小**: ~150 MB
- **用途**: 无需安装，直接运行

## 🔧 构建配置说明

### 跳过签名

在 `package.json` 中已配置：

```json
{
  "build": {
    "win": {
      "sign": null,
      "signingHashAlgorithms": []
    }
  }
}
```

这样可以在没有代码签名证书的情况下构建 Windows 应用。

**注意**: 未签名的应用会触发 Windows Defender 的 SmartScreen 警告。

### 添加代码签名（可选）

如果你有代码签名证书：

```json
{
  "build": {
    "win": {
      "certificateFile": "path/to/cert.pfx",
      "certificatePassword": "your-password",
      "signingHashAlgorithms": ["sha256"]
    }
  }
}
```

## 🐛 常见构建问题

### 问题 1: Wine 错误

**错误信息**:
```
⨯ wine is required, please see https://electron.build/multi-platform-build#linux
```

**原因**: 在 Linux/WSL 环境下构建 Windows 安装程序需要 Wine。

**解决方案 1** (推荐): 使用 `--dir` 只生成未打包版本
```bash
npm run build:win  # 已配置 --dir
```

**解决方案 2**: 安装 Wine
```bash
# Ubuntu/Debian
sudo apt install wine wine64

# 然后重新构建
npm run build:win:installer
```

**解决方案 3**: 在 Windows 系统上构建
```cmd
npm run build:win:installer
```

### 问题 2: better-sqlite3 编译失败

**错误信息**:
```
Error: Cannot find module 'better-sqlite3'
```

**解决方案**:
```bash
# 重新构建 native 模块
npm rebuild better-sqlite3 --build-from-source

# 或清理后重装
rm -rf node_modules
npm install
```

### 问题 3: 构建体积过大

**当前大小**: ~150-285 MB

**原因**: Electron 内置完整的 Chromium 浏览器

**优化方案**:
1. 启用 asar 压缩（已默认启用）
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

## 📝 构建脚本说明

| 命令 | 输出 | 大小 | 用途 |
|------|------|------|------|
| `npm run build:win` | win-unpacked/ | 285 MB | 开发测试 |
| `npm run build:win:installer` | Setup.exe | 110 MB | 分发安装 |
| `npm run build:win:portable` | Portable.exe | 150 MB | 便携运行 |

## 🚀 完整构建流程

### 1. 准备环境

```bash
# 安装依赖
npm install

# 确保 .env 配置正确（如果需要）
cp .env.example .env
```

### 2. 执行构建

```bash
# 开发测试用
npm run build:win

# 生产分发用
npm run build:win:installer
```

### 3. 测试应用

```bash
# 测试未打包版本
cd release/win-unpacked
./Meow\ Browser.exe

# 测试安装程序
# 在 Windows 中双击 Setup.exe
```

### 4. 打包分发

```bash
# 创建 ZIP 压缩包
cd release
zip -r Meow-Browser-v0.1.0-Portable.zip win-unpacked/

# 或直接分发安装程序
# Setup.exe 可直接分发
```

## 🌍 多平台构建

### macOS

```bash
npm run build
# 输出: release/Meow Browser-0.1.0.dmg
```

**要求**: 必须在 macOS 系统上构建

### Linux

```bash
npm run build
# 输出: release/Meow Browser-0.1.0.AppImage
```

可以在 Linux 或 WSL 中构建。

## 🎯 CI/CD 构建

### GitHub Actions

创建 `.github/workflows/build.yml`:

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

      - name: Install dependencies
        run: npm install

      - name: Build
        run: npm run build:win:installer

      - name: Upload artifact
        uses: actions/upload-artifact@v3
        with:
          name: windows-installer
          path: release/*.exe
```

## 📊 构建时间估算

- **首次构建**: 5-10 分钟（需下载 Electron 和依赖）
- **后续构建**: 1-3 分钟
- **未打包版本**: 1-2 分钟
- **完整安装包**: 2-5 分钟

## ✅ 构建检查清单

- [ ] 已安装所有依赖
- [ ] 已配置 .env（如果需要）
- [ ] 代码无 TypeScript 错误
- [ ] 前端构建成功
- [ ] Electron 主进程构建成功
- [ ] 应用可正常启动
- [ ] 所有核心功能可用
- [ ] Windows Defender 警告已知晓

## 🔐 发布前检查

如果要公开发布：

- [ ] 更新版本号 (`package.json`)
- [ ] 更新 CHANGELOG
- [ ] 准备发布说明
- [ ] 测试安装程序
- [ ] 考虑代码签名
- [ ] 创建 GitHub Release
- [ ] 上传安装包

---

**祝构建顺利！** 🎉

如有问题，请查看 [BUILD.md](./BUILD.md) 获取更多详细信息。

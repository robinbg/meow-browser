# Meow Browser - 5分钟快速开始

## 🚀 一键启动

### Linux / macOS

```bash
cd meow-browser
./START.sh
```

### Windows

双击 `START.bat` 或在命令行运行：

```cmd
cd meow-browser
START.bat
```

## 📋 前置要求

安装完成后再启动：

- [Node.js 18+](https://nodejs.org/)
- 一个有效的 OpenAI API Key

## ⚙️ 配置 API Key

首次启动后，编辑 `.env` 文件：

```bash
OPENAI_API_KEY=sk-你的实际密钥
```

保存后重启应用。

## 🎯 快速测试

1. **打开浏览器** → 输入 `https://codeforces.com`
2. **登录账号** → 使用你的 Codeforces 账号
3. **打开题目** → 任意题目页面
4. **使用 IDE** → 右侧边栏切换到"编辑器"
5. **AI 辅导** → 切换到"AI辅导"标签，输入问题

## 🐛 常见问题

### 窗口显示空白？

**解决**: 等待 10-30 秒，Vite 正在编译。

### 端口被占用？

**解决**: 修改 `vite.config.ts` 中的 `server.port`。

### Electron 下载慢？

**解决**:
```bash
export ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
```

## 📚 更多文档

- [完整使用指南](./GETTING_STARTED.md)
- [项目说明](./README.md)
- [设计文档](../MEOW_BROWSER_DESIGN.md)
- [实现总结](../MEOW_BROWSER_IMPLEMENTATION_SUMMARY.md)

## 💬 需要帮助？

- 查看 [GitHub Issues](https://github.com/your-repo/issues)
- 阅读常见问题
- 提交 Bug 报告

祝你使用愉快！🎉

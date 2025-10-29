#!/bin/bash

# Meow Browser 启动脚本

echo "🐱 欢迎使用 Meow Browser"
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未安装 Node.js"
    echo "请访问 https://nodejs.org/ 下载安装"
    exit 1
fi

echo "✓ Node.js 版本: $(node --version)"
echo "✓ npm 版本: $(npm --version)"
echo ""

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "📦 正在安装依赖..."
    npm install
    echo ""
fi

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo "⚠️  警告: 未找到 .env 文件"
    echo "正在从 .env.example 复制..."
    cp .env.example .env
    echo ""
    echo "⚙️  请编辑 .env 文件，填入你的 OpenAI API 密钥"
    echo ""
    read -p "按回车键继续..."
fi

# 启动应用
echo "🚀 启动 Meow Browser..."
echo ""
echo "提示:"
echo "  - 首次启动可能需要 10-30 秒"
echo "  - 如果窗口显示空白，请等待 Vite 编译完成"
echo "  - 按 Ctrl+C 停止应用"
echo ""

npm run electron:dev

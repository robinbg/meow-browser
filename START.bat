@echo off
chcp 65001 >nul

echo 🐱 欢迎使用 Meow Browser
echo.

:: 检查 Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 错误: 未安装 Node.js
    echo 请访问 https://nodejs.org/ 下载安装
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i

echo ✓ Node.js 版本: %NODE_VERSION%
echo ✓ npm 版本: %NPM_VERSION%
echo.

:: 检查依赖
if not exist "node_modules" (
    echo 📦 正在安装依赖...
    call npm install
    echo.
)

:: 检查 .env 文件
if not exist ".env" (
    echo ⚠️  警告: 未找到 .env 文件
    echo 正在从 .env.example 复制...
    copy .env.example .env
    echo.
    echo ⚙️  请编辑 .env 文件，填入你的 OpenAI API 密钥
    echo.
    pause
)

:: 启动应用
echo 🚀 启动 Meow Browser...
echo.
echo 提示:
echo   - 首次启动可能需要 10-30 秒
echo   - 如果窗口显示空白，请等待 Vite 编译完成
echo   - 按 Ctrl+C 停止应用
echo.

call npm run electron:dev

@echo off
REM Meow Browser Development Startup Script
REM
REM This script starts the development environment on Windows

echo ========================================
echo Meow Browser - Development Mode
echo ========================================
echo.

REM Check if node is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [1/3] Checking Node.js version...
node --version
npm --version
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo [2/3] Installing dependencies...
    echo This may take a few minutes on first run...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install dependencies!
        pause
        exit /b 1
    )
    echo.
) else (
    echo [2/3] Dependencies already installed.
    echo.
)

echo [3/3] Starting development server...
echo.
echo The Electron window will open automatically.
echo Press Ctrl+C to stop the dev server.
echo.
echo ========================================
echo.

REM Start development mode
call npm run dev

pause

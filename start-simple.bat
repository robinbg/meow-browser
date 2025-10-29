@echo off
echo Starting Meow Browser...
echo.
echo Current directory: %cd%
echo.

REM Change to project directory
cd /d "%~dp0"
echo Project directory: %cd%
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo node_modules not found, installing...
    npm install
)

echo.
echo Starting Electron...
echo If nothing happens, check the error messages above.
echo.

npm run electron:dev

echo.
echo Press any key to exit...
pause >nul

@echo off
REM ============================================
REM Nexus Gaming OS - Auto Install & Run Script
REM ============================================

echo.
echo ╔════════════════════════════════════════╗
echo ║  NEXUS GAMING OS - Setup & Launch     ║
echo ╚════════════════════════════════════════╝
echo.

REM Check if Node.js is installed
echo [1/3] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo ❌ Node.js is NOT installed!
    echo.
    echo Please install Node.js from: https://nodejs.org
    echo Then run this script again.
    echo.
    pause
    exit /b 1
)

echo ✓ Node.js found: 
node --version
echo.

REM Install dependencies
echo [2/3] Installing dependencies (npm install)...
echo This may take 2-5 minutes on first run...
echo.
call npm install
if errorlevel 1 (
    echo.
    echo ❌ npm install failed!
    pause
    exit /b 1
)
echo ✓ Dependencies installed successfully!
echo.

REM Run dev server
echo [3/3] Starting development server...
echo.
echo ╔════════════════════════════════════════╗
echo ║  Server starting... Open your browser  ║
echo ║  and go to: http://localhost:5173     ║
echo ╚════════════════════════════════════════╝
echo.

call npm run dev

pause

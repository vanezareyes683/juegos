@echo off
REM ============================================
REM Game Hub AAA - Inicio Rápido
REM ============================================

echo.
echo ╔════════════════════════════════════════╗
echo ║   GAME HUB AAA - INICIANDO...         ║
echo ╚════════════════════════════════════════╝
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo ❌ Node.js NO está instalado
    echo.
    echo Descarga desde: https://nodejs.org
    echo Luego ejecuta este script de nuevo
    echo.
    pause
    exit /b 1
)

echo ✓ Node.js detectado
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Instalando dependencias (primera vez)...
    call npm install
    if errorlevel 1 (
        echo ❌ Error en npm install
        pause
        exit /b 1
    )
    echo ✓ Dependencias instaladas
    echo.
)

REM Start dev server
echo ╔════════════════════════════════════════╗
echo ║  Iniciando servidor en localhost:5173 ║
echo ║  Abre tu navegador cuando esté listo  ║
echo ╚════════════════════════════════════════╝
echo.

call npm run dev

pause

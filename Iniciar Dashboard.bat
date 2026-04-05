@echo off
title Finance Dashboard

echo.
echo  ============================================
echo   💰  Finance Dashboard — Iniciando...
echo  ============================================
echo.

:: Check if node is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERRO] Node.js não encontrado!
    echo.
    echo  Por favor, instale o Node.js em:
    echo  https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo  ✔ Node.js encontrado
echo  ✔ Iniciando servidor local...
echo.

:: Change to script directory
cd /d "%~dp0"

:: Start server (opens browser automatically)
node server.js

pause

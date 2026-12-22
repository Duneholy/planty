@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Planty
if not defined OPEN_BROWSER set "OPEN_BROWSER=1"
if not defined HOST set "HOST=127.0.0.1"
if not defined PORT set "PORT=3000"

if exist "%~dp0runtime\node\node.exe" if exist "%~dp0node_modules\express\" goto launch

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\prepare-runtime.ps1"
if errorlevel 1 (
  echo.
  echo  Could not prepare Planty. Check your internet connection and try again.
  echo.
  pause
  exit /b 1
)

if exist "%~dp0runtime\node\node.exe" set "PATH=%~dp0runtime\node;%PATH%"

if not exist "%~dp0node_modules\express\" (
  echo.
  echo  Installing Planty...
  echo.
  call npm install --omit=dev
  if errorlevel 1 (
    echo.
    echo  Could not install Planty. Check your internet connection and try again.
    echo.
    pause
    exit /b 1
  )
)

:launch
set "NODE_BIN=node"
if exist "%~dp0runtime\node\node.exe" set "NODE_BIN=%~dp0runtime\node\node.exe"
"%NODE_BIN%" "%~dp0server.js"
set "CODE=%ERRORLEVEL%"
if not "%CODE%"=="0" (
  echo.
  echo  Planty stopped. You can close this window.
  echo.
  pause
)
exit /b %CODE%

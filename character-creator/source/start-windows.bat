@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo This needs Node.js. Get the LTS version from https://nodejs.org and start again.
  pause
  exit /b 1
)
node start.mjs
pause

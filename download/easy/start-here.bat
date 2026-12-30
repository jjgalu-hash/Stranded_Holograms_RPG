@echo off
title BigBangBuilder
cd /d "%~dp0"
if not exist "setup\setup.ps1" goto unpack
if not exist "game\index.html" goto unpack
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%PS%" set "PS=powershell"
"%PS%" -NoProfile -ExecutionPolicy Bypass -File "setup\setup.ps1"
echo.
echo The game has stopped. If something went wrong, send run-log.txt from this
echo folder to the friend who gave you the game.
pause
exit /b
:unpack
echo.
echo Some files are missing. Right-click the zip, choose "Extract All", open the
echo new folder and double-click start-here.bat there.
pause

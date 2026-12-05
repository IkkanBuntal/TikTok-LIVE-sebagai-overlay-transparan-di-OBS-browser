@echo off
setlocal
cd /d "%~dp0"
if not defined CONTROL_PORT set "CONTROL_PORT=3001"
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:%CONTROL_PORT%'"
set "NODE_EXEC=node"
if exist "%~dp0node.exe" set "NODE_EXEC=%~dp0node.exe"
"%NODE_EXEC%" "%~dp0server.js"
if /I "%~1"=="--hidden" exit /b
pause

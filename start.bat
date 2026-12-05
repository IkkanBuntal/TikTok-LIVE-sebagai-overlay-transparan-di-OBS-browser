@echo off
setlocal
cd /d "%~dp0"
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:3001'"
set "NODE_EXEC=node"
if exist "%~dp0node.exe" set "NODE_EXEC=%~dp0node.exe"
"%NODE_EXEC%" "%~dp0server.js"
pause

@echo off
setlocal
cd /d "%~dp0"
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:3001'"
npm start
pause

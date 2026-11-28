@echo off
cd /d "%~dp0"
echo Starting Pani Puri Simulator (game + co-op server)...
start "" http://localhost:3000/index.html
node server.js
pause

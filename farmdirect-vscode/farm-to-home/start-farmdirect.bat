@echo off
cd /d "%~dp0"
title FarmDirect Server

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:3000/api/health; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1"
if %errorlevel%==0 (
  echo FarmDirect is already running at http://127.0.0.1:3000
  start "" http://127.0.0.1:3000
  exit /b 0
)

echo Starting FarmDirect server...
start "FarmDirect Server" /min cmd /c "node server.js >> data\server.log 2>&1"
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:3000

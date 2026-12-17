@echo off
cd /d "%~dp0"
set NEXT_TELEMETRY_DISABLED=1
if not exist node_modules\.package-lock.json call npm install || goto end
if not exist .next\BUILD_ID uv run --no-project --with-requirements requirements.txt python -c "import yt_dlp, faster_whisper, PIL" || goto end
if not exist .next\BUILD_ID call npm run build || goto end
start "" /b cmd /c "timeout /t 3 >nul & start http://127.0.0.1:3210"
call npm start
:end
pause

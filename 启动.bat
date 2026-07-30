@echo off
cd /d "%~dp0"
echo.
echo   ========================================
echo     D R E A M
echo     Launching on http://localhost:3456
echo   ========================================
echo.
start "" http://localhost:3456
call npm run dev
pause

@echo off
setlocal
cd /d "%~dp0"

echo Starting DailyPulse Web Preview with Python server...
echo.

where py >nul 2>nul
if not errorlevel 1 (
  py -3 server.py
  goto done
)

where python >nul 2>nul
if not errorlevel 1 (
  python server.py
  goto done
)

echo Python was not found.
echo Use start_windows.bat instead, or install Python 3.

:done
echo.
pause

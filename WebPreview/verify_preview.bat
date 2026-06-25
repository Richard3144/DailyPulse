@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if not errorlevel 1 (
  py -3 verify_preview.py
  goto done
)

where python >nul 2>nul
if not errorlevel 1 (
  python verify_preview.py
  goto done
)

echo Python was not found. Basic direct-open mode does not require Python.
echo Please double-click index.html directly.

:done
echo.
pause

@echo off
setlocal
cd /d "%~dp0"

echo Opening DailyPulse Web Preview without Python server...
echo.

set "PREVIEW_FILE=%~dp0index.html"

if not exist "%PREVIEW_FILE%" (
  echo Cannot find:
  echo %PREVIEW_FILE%
  echo.
  pause
  exit /b 1
)

echo File:
echo %PREVIEW_FILE%
echo.
echo If the browser does not open, manually double-click index.html in this folder.
echo.

set "EDGE_EXE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE_EXE%" (
  start "" "%EDGE_EXE%" "%PREVIEW_FILE%"
  goto opened
)

set "EDGE_EXE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE_EXE%" (
  start "" "%EDGE_EXE%" "%PREVIEW_FILE%"
  goto opened
)

where msedge >nul 2>nul
if not errorlevel 1 (
  start "" msedge "%PREVIEW_FILE%"
  goto opened
)

where chrome >nul 2>nul
if not errorlevel 1 (
  start "" chrome "%PREVIEW_FILE%"
  goto opened
)

start "" "%PREVIEW_FILE%"

:opened

echo.
pause

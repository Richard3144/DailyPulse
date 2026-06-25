@echo off
setlocal
cd /d "%~dp0"
python server.py --host 0.0.0.0 --port 8000 --no-open
endlocal

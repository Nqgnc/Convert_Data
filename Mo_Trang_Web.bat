@echo off
cd /d "%~dp0"
start "" /MIN pythonw "maps_preview_server.py"
timeout /t 1 /nobreak >nul
start "" "index.html"

@echo off
REM Starts a tiny local web server and opens the game (needed for ES modules + custom sounds).
cd /d "%~dp0"
start "" http://localhost:8765/index.html
python -m http.server 8765 || py -m http.server 8765 || npx --yes serve -l 8765 .

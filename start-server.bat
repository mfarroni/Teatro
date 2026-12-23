@echo off
echo Starting backend and frontend servers...
start "" cmd /k "npm run dev:backend"
start "" cmd /k "npm run dev:frontend"

@echo off
setlocal
cd /d "%~dp0"
echo Starting Semiconductor Backend Test ^& 6-Side AVI 3D Simulator...
powershell -NoProfile -ExecutionPolicy Bypass -File ".\serve.ps1"
if errorlevel 1 (
  echo.
  echo Server exited with an error. Press any key to close.
  pause
)
endlocal

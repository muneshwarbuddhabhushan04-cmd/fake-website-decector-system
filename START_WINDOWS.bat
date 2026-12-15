@echo off
setlocal
cd /d "%~dp0"

echo ========================================
echo       AI FITYSTYLE - Windows Launcher
echo ========================================

where python >nul 2>nul
if errorlevel 1 (
  echo Python was not found. Install Python 3.10 or newer.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm were not found. Install Node.js 20 or newer.
  pause
  exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv
  if errorlevel 1 goto failed
)
call ".venv\Scripts\activate.bat"
python -m pip install --upgrade pip
if errorlevel 1 goto failed
pip install -r requirements.txt
if errorlevel 1 goto failed

if not exist "node_modules" (
  echo Installing website dependencies. This may take several minutes...
  npm install
  if errorlevel 1 goto failed
)

python app.py
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo Startup failed. Read the error above, then try again.
pause
exit /b 1

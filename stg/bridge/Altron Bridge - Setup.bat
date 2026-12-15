@echo off
title Altron PC Bridge - Setup
cd /d "%~dp0"
echo Altron PC Bridge setup
echo.
py -3 --version >nul 2>&1
if errorlevel 1 (
  echo Python not found. Installing Python 3.12 ...
  winget install -e --id Python.Python.3.12 --source winget --accept-source-agreements --accept-package-agreements
  if errorlevel 1 (
    echo.
    echo Auto install failed. Opening python.org - download Python 3.12, tick "Add python.exe to PATH", install.
    start https://www.python.org/downloads/windows/
  ) else (
    echo.
    echo Python installed.
  )
  echo Close this window and run this setup again.
  pause
  exit /b
)
py -3 -m pip install --user --upgrade pywin32
if errorlevel 1 ( echo Could not install pywin32. Check internet and try again. & pause & exit /b )
echo.
echo Adding Altron Bridge to Windows start-up ...
set "SC=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Altron Bridge.bat"
> "%SC%" echo @echo off
>> "%SC%" echo cd /d "%~dp0"
>> "%SC%" echo start "Altron PC Bridge" /min cmd /c "Altron Bridge - Start.bat"
echo Done. Starting the bridge now.
start "Altron PC Bridge" cmd /c "Altron Bridge - Start.bat"
pause

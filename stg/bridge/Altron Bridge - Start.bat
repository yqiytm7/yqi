@echo off
title Altron PC Bridge
cd /d "%~dp0"
:run
py -3 altron_bridge.py
echo Bridge stopped - restarting in 5 seconds ...
timeout /t 5 /nobreak >nul
goto run

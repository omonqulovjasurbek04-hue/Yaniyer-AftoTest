@echo off
REM Android loyihani GitHub'ga yuklash (Yangiyer-Avtotest -> Mobile/). Ikki marta bosing.
REM Izoh bilan: github-yuklash.bat "Tariflar qo'shildi"
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\github-push.ps1" -Msg "%~1"
echo.
pause

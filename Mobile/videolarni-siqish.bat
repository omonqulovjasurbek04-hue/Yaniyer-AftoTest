@echo off
REM Videolarni siqish. Ikki marta bosing yoki terminalda:
REM   videolarni-siqish.bat        -> bilet raqamini so'raydi
REM   videolarni-siqish.bat 2      -> faqat 2-bilet
REM   videolarni-siqish.bat all    -> hamma videolar
REM Natija: ..\assets\shablonlar\videolar-siqilgan\  (tayyorlari qayta siqilmaydi)
cd /d "%~dp0"

set "B=%~1"
if "%B%"=="" (
  echo.
  echo  Qaysi biletni siqay? Raqam yozing ^(masalan 2^), hammasi uchun Enter bosing.
  set /p "B=  Bilet: "
)

if "%B%"=="" set "B=all"
if /i "%B%"=="all" (
  echo.
  echo  Hamma videolar siqiladi ^(bir necha soat^). To'xtatish: Ctrl+C, qayta ishga tushirsangiz davom etadi.
  echo.
  powershell -NoProfile -ExecutionPolicy Bypass -File "tools\compress-videos.ps1" -Preset veryfast
) else (
  echo.
  echo  %B%-bilet videolari siqilmoqda...
  echo.
  powershell -NoProfile -ExecutionPolicy Bypass -File "tools\compress-videos.ps1" -Only "%B%_*" -Preset veryfast
)

echo.
pause

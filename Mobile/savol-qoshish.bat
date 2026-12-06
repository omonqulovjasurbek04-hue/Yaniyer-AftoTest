@echo off
REM Savol qo'shish dasturi. Ikki marta bosing - brauzerda ochiladi.
REM Oyna ochiq turguncha dastur ishlaydi. Yopish: shu oynani yoping yoki Ctrl+C.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org dan o'rnating. & pause & exit /b 1)
node editor\server.js --open
pause

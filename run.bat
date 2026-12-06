@echo off
setlocal
cd /d "%~dp0"
set "NODE_ENV=development"
rem Let Prisma and the backend load the project-specific Backend\.env instead of inherited machine variables.
set "DATABASE_URL="

echo ============================================
echo    Yangiyer Avtotest - Frontend
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [XATO] Node.js topilmadi. https://nodejs.org dan o'rnating.
    pause
    exit /b 1
)

if not exist "Frontend\package.json" (
    echo [XATO] Frontend\package.json topilmadi.
    pause
    exit /b 1
)

if not exist "Frontend\node_modules" (
    echo [1/2] Paketlar o'rnatilmoqda...
    pushd "Frontend"
    if exist package-lock.json (
        call npm ci
    ) else (
        call npm install
    )
    if errorlevel 1 (
        popd
        echo [XATO] npm install bajarilmadi.
        pause
        exit /b 1
    )
    popd
) else (
    echo [1/2] Paketlar mavjud.
)

if not exist "Backend\.env" (
    echo Backend\.env.example asosida Backend\.env yarating va DATABASE_URL ni sozlang.
    pause
    exit /b 1
)
if exist "Backend\.local\postgres\PG_VERSION" (
    call :ensure_local_postgres
    if errorlevel 1 (
        pause
        exit /b 1
    )
)
pushd Backend
if not exist node_modules (
    if exist package-lock.json (
        call npm ci
    ) else (
        call npm install
    )
    if errorlevel 1 (
        popd
        echo [XATO] Backend paketlari o'rnatilmadi.
        pause
        exit /b 1
    )
)
call npm run prisma:generate
if errorlevel 1 (
    popd
    echo [XATO] Prisma client yaratilmadi.
    pause
    exit /b 1
)
call npm run prisma:deploy
if errorlevel 1 (
    popd
    echo [XATO] Prisma migratsiyalari qo'llanmadi. DATABASE_URL va PostgreSQL holatini tekshiring.
    pause
    exit /b 1
)
popd
start "Avtotest Backend" /D "%~dp0Backend" cmd /k "npm run dev"
echo Backend ishga tushishi kutilmoqda...
call :wait_for_backend
if errorlevel 1 (
    echo [XATO] Backend 60 soniyada ishga tushmadi.
    echo Avtotest Backend oynasidagi xabarlarni tekshiring.
    pause
    exit /b 1
)
echo [2/2] Frontend ishga tushirilmoqda...
echo.
echo   Manzil: http://localhost:5173/
echo   To'xtatish uchun ochilgan oynani yoping.
echo.

start "Avtotest Frontend" /D "%~dp0Frontend" cmd /k "npm run dev -- --port 5173 --strictPort"
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173/"

pause
endlocal
exit /b 0

:wait_for_backend
for /l %%I in (1,1,30) do (
    node -e "fetch('http://127.0.0.1:5000/api/health/live',{signal:AbortSignal.timeout(2000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >nul 2>nul
    if not errorlevel 1 exit /b 0
    timeout /t 2 /nobreak >nul
)
exit /b 1

:ensure_local_postgres
setlocal
set "PG_DATA=Backend\.local\postgres"
set /p "PG_MAJOR="<"%PG_DATA%\PG_VERSION"
set "PG_CTL=%ProgramFiles%\PostgreSQL\%PG_MAJOR%\bin\pg_ctl.exe"
if not exist "%PG_CTL%" set "PG_CTL="
if not defined PG_CTL for /f "delims=" %%I in ('where pg_ctl.exe 2^>nul') do if not defined PG_CTL set "PG_CTL=%%I"
if not defined PG_CTL (
    echo [XATO] PostgreSQL %PG_MAJOR% uchun pg_ctl.exe topilmadi.
    echo PostgreSQL %PG_MAJOR% ni o'rnating yoki uning bin papkasini PATH ga qo'shing.
    endlocal
    exit /b 1
)
set "PG_CTL_VERSION="
set "PG_CTL_MAJOR="
for /f "tokens=3" %%V in ('"%PG_CTL%" --version 2^>nul') do set "PG_CTL_VERSION=%%V"
for /f "tokens=1 delims=." %%V in ("%PG_CTL_VERSION%") do set "PG_CTL_MAJOR=%%V"
if not "%PG_CTL_MAJOR%"=="%PG_MAJOR%" (
    echo [XATO] PostgreSQL ma'lumotlari %PG_MAJOR%-versiya, lekin pg_ctl %PG_CTL_VERSION%.
    echo Mos versiyadagi PostgreSQL ni o'rnating.
    endlocal
    exit /b 1
)
"%PG_CTL%" -D "%PG_DATA%" status >nul 2>nul
if not errorlevel 1 (
    echo PostgreSQL %PG_MAJOR% allaqachon ishlayapti.
    endlocal
    exit /b 0
)
echo PostgreSQL %PG_MAJOR% ishga tushirilmoqda...
"%PG_CTL%" -D "%PG_DATA%" -l "Backend\.local\postgres.log" -w start
if errorlevel 1 (
    echo [XATO] Mahalliy PostgreSQL ishga tushmadi.
    echo Tafsilotlar: Backend\.local\postgres.log
    endlocal
    exit /b 1
)
endlocal
exit /b 0

# Android loyihani GitHub'ga yuklash: TheAbdullayevDev/Yangiyer-Avtotest -> Mobile/ papkasi
#   mobile\github-yuklash.bat              (yoki: powershell -File tools\github-push.ps1 -Msg "izoh")
# Repo nusxasi: C:\PRAVA TEST + MOBILE\Yangiyer-Avtotest (birinchi marta o'zi yuklab oladi).
# mobile\ dagi fayllar Mobile\ ga ko'chiriladi (robocopy /MIR), keyin faqat Mobile\ commit + push qilinadi.
# Boshqa papkalar (Backend, Frontend, deploy) o'zgartirilmaydi.
# YUKLANMAYDI: keystore (imzo kaliti va parollar), node_modules, dist (APK), build fayllari, videos, tools\ffmpeg, zaxiralar.
# Web sayt uchun: -Web  ->  C:\PRAVA TEST + MOBILE\ (index.html, pages, js, css, assets) Frontend/ papkasiga
param([string]$Msg = "", [switch]$Web)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent                           # ...\mobile
$repo = Join-Path (Split-Path $root -Parent) 'Yangiyer-Avtotest'   # ...\Yangiyer-Avtotest
$url = 'https://github.com/TheAbdullayevDev/Yangiyer-Avtotest.git'
$sub = if ($Web) { 'Frontend' } else { 'Mobile' }
$dst = Join-Path $repo $sub
$src = if ($Web) { Split-Path $root -Parent } else { $root }

function Invoke-Git { & git.exe -C $repo @args; if ($LASTEXITCODE -ne 0) { throw "git $($args -join ' ') - xatolik" } }

if (-not (Test-Path (Join-Path $repo '.git'))) {
  Write-Host "Repo yuklab olinmoqda: $repo"
  & git clone $url $repo; if ($LASTEXITCODE -ne 0) { throw "git clone - xatolik" }
} else {
  Write-Host "Repo yangilanmoqda (git pull)..."
  Invoke-Git pull --rebase --autostash
}

Write-Host "Fayllar $sub\ ga ko'chirilmoqda..."
if ($Web) {
  # sayt: mobil loyiha, repo nusxasi va videolar (31 GB) kirmaydi
  $proj = $src
  $xd = @('.git', 'node_modules', 'videolar', 'videolar-siqilgan', (Join-Path $proj 'mobile'), (Join-Path $proj 'Yangiyer-Avtotest'),
    (Join-Path $proj 'videlar'), (Join-Path $proj 'Mobile app'))
  $xf = @('*.jks', '*.keystore', 'keystore.properties', '*.apk', '*.mov', '*.mp4')
} else {
$xd = @('node_modules', 'dist', 'keystore', 'videos', '.git', '.idea', '.gradle', 'backup-*',
  (Join-Path $root 'tools\ffmpeg'), (Join-Path $root 'android\app\build'), (Join-Path $root 'android\build'),
  (Join-Path $root 'android\app\src\main\assets\public'), (Join-Path $root 'android\capacitor-cordova-android-plugins'))
$xf = @('*.jks', '*.keystore', 'keystore.properties', 'local.properties', '*.apk', '*.aab', 'images.json')
}
& robocopy $src $dst /MIR /R:2 /W:1 /XD $xd /XF $xf /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy xatolik: $LASTEXITCODE" }

# xavfsizlik: imzo kaliti hech qachon tushmasin
$bad = Get-ChildItem $dst -Recurse -File -Include *.jks, *.keystore, keystore.properties -ErrorAction SilentlyContinue
if ($bad) { throw "XAVF: imzo kaliti topildi, yuklash to'xtatildi: $($bad.FullName -join ', ')" }

Invoke-Git add -A -- $sub
& git -C $repo diff --cached --quiet -- $sub
if ($LASTEXITCODE -eq 0) { Write-Host "Yangi o'zgarish yo'q - hammasi GitHub'da."; exit 0 }
& git -C $repo diff --cached --stat -- $sub | Select-Object -Last 1
if (-not $Msg) { $Msg = if ($Web) { "Frontend: web sayt yangilandi ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))" } else { "Mobile: Android ilova yangilandi ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))" } }
Invoke-Git commit -q -m $Msg -- $sub
Invoke-Git push
Write-Host ""
Write-Host "Tayyor: https://github.com/TheAbdullayevDev/Yangiyer-Avtotest/tree/main/$sub"

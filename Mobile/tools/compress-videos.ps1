# Video darsliklarni siqish (serverga yuklashdan oldin). mobile papkasida:
#   powershell -ExecutionPolicy Bypass -File tools\compress-videos.ps1                 # hammasi
#   powershell -ExecutionPolicy Bypass -File tools\compress-videos.ps1 -Only "1_*"     # faqat 1-bilet
#   powershell -ExecutionPolicy Bypass -File tools\compress-videos.ps1 -Height 480 -Crf 30   # yanada kichik
#
# Natija: assets\shablonlar\videolar-siqilgan\1_1.mov ... (nomlar o'zgarmaydi)
# Fayl ichi H.264 + AAC (MP4), "faststart" bilan - telefonda tez boshlanadi va hamma joyda o'ynaydi.
# Kengaytma .mov qoladi, shuning uchun ilovadagi config.js (videoExt: '.mov') o'zgarmaydi.
# Asl videolar o'zgartirilmaydi. Skriptni to'xtatib, qayta ishga tushirsa bo'ladi - tayyorlari o'tkazib yuboriladi.
# ffmpeg topilmasa, tools\ffmpeg ga o'zi yuklab oladi (~90 MB, bir marta).
param(
  [string]$Src = "",
  [string]$Out = "",
  [string]$Only = "*",
  [int]$Height = 720,   # maksimal balandlik (720p). Kichik videolar kattalashtirilmaydi
  [int]$Crf = 28,       # sifat: 23 = yaxshi/katta, 28 = o'rtacha (tavsiya), 32 = kichik/past
  [string]$Preset = "medium"  # tezlik: veryfast (tez, kattaroq) ... slow (sekin, kichikroq)
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent            # mobile
$proj = Split-Path $root -Parent                    # PRAVA TEST + MOBILE
if (-not $Src) { $Src = Join-Path $proj 'assets\shablonlar\videolar' }
if (-not $Out) { $Out = Join-Path $proj 'assets\shablonlar\videolar-siqilgan' }

# ---- ffmpeg ni topish yoki yuklab olish ----
function Find-Ffmpeg {
  $c = Get-Command ffmpeg -ErrorAction SilentlyContinue
  if ($c) { return $c.Source }
  $local = Get-ChildItem (Join-Path $PSScriptRoot 'ffmpeg') -Filter ffmpeg.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($local) { return $local.FullName }
  Write-Host "ffmpeg topilmadi - yuklab olinmoqda (bir marta)..."
  $dir = Join-Path $PSScriptRoot 'ffmpeg'
  New-Item -ItemType Directory -Force $dir | Out-Null
  $zip = Join-Path $dir 'ffmpeg.zip'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' -OutFile $zip
  Expand-Archive $zip -DestinationPath $dir -Force
  Remove-Item $zip
  $local = Get-ChildItem $dir -Filter ffmpeg.exe -Recurse | Select-Object -First 1
  if (-not $local) { throw "ffmpeg yuklab olinmadi" }
  return $local.FullName
}
$ff = Find-Ffmpeg
Write-Host "ffmpeg: $ff"

if (-not (Test-Path $Src)) { throw "Videolar papkasi topilmadi: $Src" }
New-Item -ItemType Directory -Force $Out | Out-Null
$files = Get-ChildItem $Src -File | Where-Object { $_.Extension -match '^\.(mov|mp4|m4v|avi|mkv)$' -and $_.BaseName -like $Only } | Sort-Object { [int]($_.BaseName -replace '_.*', '') }, { [int](($_.BaseName -replace '^[^_]*_', '') -replace '\D', '0') }
if (-not $files) { throw "Mos video topilmadi: $Src\$Only" }

$n = 0; $inTotal = 0; $outTotal = 0; $failed = @()
$sw = [Diagnostics.Stopwatch]::StartNew()
foreach ($f in $files) {
  $n++
  $dst = Join-Path $Out ($f.BaseName + '.mov')
  if ((Test-Path $dst) -and (Get-Item $dst).Length -gt 0) {
    $inTotal += $f.Length; $outTotal += (Get-Item $dst).Length
    continue
  }
  $tmp = $dst + '.tmp'
  Write-Host ("[{0}/{1}] {2}  ({3:N1} MB)" -f $n, $files.Count, $f.Name, ($f.Length / 1MB)) -NoNewline
  # -f mp4: ichi MP4; scale: balandlik $Height dan oshmasin, eni juft son; yuv420p: barcha telefonlar o'ynaydi
  & $ff -hide_banner -loglevel error -y -i $f.FullName `
    -vf "scale=-2:'min($Height,ih)'" -c:v libx264 -preset $Preset -crf $Crf -profile:v high -pix_fmt yuv420p `
    -c:a aac -b:a 96k -movflags +faststart -f mp4 $tmp
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tmp)) {
    Write-Host "  XATO" -ForegroundColor Red; $failed += $f.Name
    Remove-Item $tmp -ErrorAction SilentlyContinue; continue
  }
  Move-Item $tmp $dst -Force
  $o = (Get-Item $dst).Length
  $inTotal += $f.Length; $outTotal += $o
  Write-Host ("  ->  {0:N1} MB  ({1:N0}%)" -f ($o / 1MB), ($o * 100 / [Math]::Max(1, $f.Length)))
}
Write-Host ""
Write-Host ("Tayyor: {0} ta video, {1:N0} MB -> {2:N0} MB, vaqt {3:hh\:mm\:ss}" -f $files.Count, ($inTotal / 1MB), ($outTotal / 1MB), $sw.Elapsed)
Write-Host "Natija papkasi: $Out"
if ($failed.Count) { Write-Host ("Siqilmaganlar ({0}): {1}" -f $failed.Count, ($failed -join ', ')) -ForegroundColor Yellow }

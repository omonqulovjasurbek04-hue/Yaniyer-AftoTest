# Rasmlarni telefon uchun siqish: kengligi ko'pi bilan 1024px, JPEG sifat 78.
# Ishga tushirish (mobile papkasida): powershell -ExecutionPolicy Bypass -File tools\compress-images.ps1
# Oldin tools\build-data.js ishlagan bo'lishi kerak (tools\images.json yaratiladi).
param([int]$MaxWidth = 1024, [int]$Quality = 78)
Add-Type -AssemblyName System.Drawing
$list = Get-Content (Join-Path $PSScriptRoot 'images.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$params = New-Object System.Drawing.Imaging.EncoderParameters(1)
$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)
$done = 0; $skip = 0
foreach ($it in $list) {
  if ((Test-Path $it.dst) -and ((Get-Item $it.dst).LastWriteTime -ge (Get-Item $it.src).LastWriteTime)) { $skip++; continue }
  if ($it.dst -like '*.webp') { Copy-Item $it.src $it.dst -Force; $done++; continue }
  $img = [System.Drawing.Image]::FromFile($it.src)
  try {
    $max = if ($it.w) { [int]$it.w } else { $MaxWidth }
    $w = [Math]::Min($max, $img.Width); $h = [int]($img.Height * $w / $img.Width)
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    if (-not $it.png) { $g.Clear([System.Drawing.Color]::White) }
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $w, $h)
    if ($it.png) { $bmp.Save($it.dst, [System.Drawing.Imaging.ImageFormat]::Png) } else { $bmp.Save($it.dst, $codec, $params) }
    $g.Dispose(); $bmp.Dispose(); $done++
  } finally { $img.Dispose() }
}
$size = (Get-ChildItem (Split-Path $list[0].dst) -File | Measure-Object Length -Sum).Sum / 1MB
"Siqildi: $done, o'zgarmagan: $skip, www\img jami: {0:N1} MB" -f $size

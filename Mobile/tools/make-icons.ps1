# Android ilova ikonkasi va splash ekranini logo2.png dan yaratadi.
# Ishga tushirish (mobile papkasida): powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
# "npx cap add android" qayta qilinsa, shu skriptni yana ishga tushiring.
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$res = Join-Path $root 'android\app\src\main\res'
$logoPath = Join-Path (Split-Path $root -Parent) 'Data\images\logo2.png'
if (-not (Test-Path $res)) { throw "android papkasi yo'q - avval: npx cap add android" }
$logo = [System.Drawing.Image]::FromFile($logoPath)
$bg = [System.Drawing.ColorTranslator]::FromHtml('#141414')

function New-Canvas([int]$w, [int]$h) {
  $b = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($b)
  $g.SmoothingMode = 'AntiAlias'; $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
  return @($b, $g)
}
# Logoni doira shaklida (burchaklardagi oq joysiz) chizadi
function Draw-Logo($g, [float]$x, [float]$y, [float]$d) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddEllipse($x + 1, $y + 1, $d - 2, $d - 2)
  $g.SetClip($path); $g.DrawImage($logo, $x, $y, $d, $d); $g.ResetClip(); $path.Dispose()
}
function Save-Png($b, $g, $file) { $g.Dispose(); $b.Save($file, [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose() }

$dens = @{ 'mdpi' = 1; 'hdpi' = 1.5; 'xhdpi' = 2; 'xxhdpi' = 3; 'xxxhdpi' = 4 }
foreach ($k in $dens.Keys) {
  $s = $dens[$k]; $dir = Join-Path $res "mipmap-$k"
  $n = [int](48 * $s)
  foreach ($name in 'ic_launcher.png', 'ic_launcher_round.png') {
    $c = New-Canvas $n $n; Draw-Logo $c[1] 0 0 $n; Save-Png $c[0] $c[1] (Join-Path $dir $name)
  }
  # Adaptiv ikonka: 108dp maydon, logo xavfsiz zonada (~64%)
  $f = [int](108 * $s); $d = $f * 0.64; $o = ($f - $d) / 2
  $c = New-Canvas $f $f; Draw-Logo $c[1] $o $o $d; Save-Png $c[0] $c[1] (Join-Path $dir 'ic_launcher_foreground.png')
}

# Splash: qora fon + markazda logo (mavjud o'lchamlar saqlanadi)
Get-ChildItem $res -Recurse -Filter splash.png | ForEach-Object {
  $old = [System.Drawing.Image]::FromFile($_.FullName); $w = $old.Width; $h = $old.Height; $old.Dispose()
  $c = New-Canvas $w $h; $c[1].Clear($bg)
  $d = [Math]::Min($w, $h) * 0.32; Draw-Logo $c[1] (($w - $d) / 2) (($h - $d) / 2) $d
  Save-Png $c[0] $c[1] $_.FullName
}
$logo.Dispose()

# Ikonka orqa foni va tema ranglari
$utf8 = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $res 'values\ic_launcher_background.xml'), "<?xml version=`"1.0`" encoding=`"utf-8`"?>`n<resources>`n    <color name=`"ic_launcher_background`">#141414</color>`n</resources>`n", $utf8)

$styles = @'
<?xml version="1.0" encoding="utf-8"?>
<resources>

    <!-- Base application theme. -->
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
    </style>

    <!-- Ilova: qora tepa va pastki panel (dizayn foni #141414) -->
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/app_bg</item>
        <item name="android:statusBarColor">@color/app_bg</item>
        <item name="android:navigationBarColor">@color/app_bg</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar">false</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/app_bg</item>
    </style>

    <color name="app_bg">#141414</color>
</resources>
'@
[IO.File]::WriteAllText((Join-Path $res 'values\styles.xml'), $styles, $utf8)
"Ikonkalar, splash va tema yangilandi."

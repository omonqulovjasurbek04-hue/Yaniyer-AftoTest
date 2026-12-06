# Imzolangan release APK yig'ish: mobile papkasida  ->  npm run apk
# Natija: dist\PravaTest-<versiya>.apk
# Sinov nusxasi (eski ilova yonida alohida): npm run apk -- -V2  ->  dist\PravaTest-<versiya>-v2.apk
# Talablar: Android Studio (ichidagi Java), keystore\keystore.properties
param([switch]$V2)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$env:JAVA_HOME = "$env:ProgramFiles\Android\Android Studio\jbr"
if (-not (Test-Path "$env:JAVA_HOME\bin\java.exe")) { throw "Android Studio topilmadi: $env:JAVA_HOME" }
if (-not (Test-Path "$root\keystore\keystore.properties")) { throw "keystore\keystore.properties yo'q - APK imzolanmaydi" }

# Versiya config.js dan olinadi va build.gradle bilan solishtiriladi
$ver = (Select-String -Path "$root\www\js\config.js" -Pattern "version:\s*'([^']+)'").Matches[0].Groups[1].Value
$gradle = Get-Content "$root\android\app\build.gradle" -Raw
$gv = [regex]::Match($gradle, 'versionName "([^"]+)"').Groups[1].Value
if ($gv -ne $ver) { throw "Versiya mos emas: config.js = $ver, build.gradle versionName = $gv. Ikkalasini bir xil qiling va versionCode ni oshiring." }
if ((Get-Content "$root\www\js\config.js" -Raw) -match 'devSkipLicense:\s*true') { throw "config.js da devSkipLicense: true - APK uchun false qiling!" }

Push-Location $root
try {
  if (!$env:AVTOTEST_API_URL -or ([uri]$env:AVTOTEST_API_URL).Scheme -ne 'https') {
    throw "Release APK uchun AVTOTEST_API_URL ni backendning HTTPS /api manziliga sozlang."
  }
  npx cap sync android
  if ($LASTEXITCODE -ne 0) { throw "Capacitor sync bajarilmadi" }
  Push-Location android
  if ($V2) { .\gradlew.bat assembleRelease -q -Pv2 } else { .\gradlew.bat assembleRelease -q }
  Pop-Location
  New-Item -ItemType Directory -Force "$root\dist" | Out-Null
  $out = "$root\dist\PravaTest-$ver$(if ($V2) { '-v2' }).apk"
  Copy-Item "$root\android\app\build\outputs\apk\release\app-release.apk" $out -Force
  "Tayyor: $out ({0:N1} MB)" -f ((Get-Item $out).Length / 1MB)
} finally { Pop-Location }

<#
  Upload the encrypted question HLS (Data/hls) to the private S3 bucket
  through the backend's own script (Backend/src/scripts/syncQuestionHls.ts).

  - Secrets are read from environment variables ONLY and are never printed.
  - Default run is a dry run: it validates the 20 packages and checks that the
    AES secret matches the encrypted segments. Nothing is uploaded.
  - Add -Upload to really upload. Files already in the bucket with the same
    size are skipped, so the script is safe to re-run after an interruption.
  - The AES key itself is never uploaded (the server derives it from the secret).

  Set these in YOUR OWN PowerShell session first (do not paste them into chat):
    $env:S3_BUCKET            = "eavto-media"
    $env:S3_ENDPOINT          = "<endpoint from the Neon storage Connect dialog>"
    $env:S3_REGION            = "<region from the same dialog>"
    $env:S3_FORCE_PATH_STYLE  = "true"
    $env:S3_ACCESS_KEY_ID     = "<key id>"
    $env:S3_SECRET_ACCESS_KEY = "<secret>"
    $env:MEDIA_SIGNING_SECRET = "<same value as on Render>"   # or QUESTION_HLS_SECRET if Render sets it

  Usage:
    .\deploy\upload-hls.ps1            # dry run
    .\deploy\upload-hls.ps1 -Upload    # upload
#>
[CmdletBinding()]
param([switch]$Upload)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "Backend"

$required = @("S3_BUCKET", "S3_ENDPOINT", "S3_REGION", "S3_FORCE_PATH_STYLE")
if ($Upload) { $required += @("S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY") }
$missing = $required | Where-Object { -not [Environment]::GetEnvironmentVariable($_) }
if (-not $env:MEDIA_SIGNING_SECRET -and -not $env:QUESTION_HLS_SECRET) {
  $missing += "MEDIA_SIGNING_SECRET (or QUESTION_HLS_SECRET)"
}
if ($missing) {
  Write-Host "Missing environment variables (names only): $($missing -join ', ')" -ForegroundColor Red
  exit 1
}
if ($env:S3_FORCE_PATH_STYLE -ne "true") {
  Write-Host "Warning: S3_FORCE_PATH_STYLE is not 'true'. Neon storage uses path-style addressing." -ForegroundColor Yellow
}

if (-not (Test-Path (Join-Path $root "Data\hls"))) {
  Write-Host "Data\hls not found in $root" -ForegroundColor Red
  exit 1
}

Push-Location $backend
try {
  Write-Host "== Dry run: validating packages and AES secret ==" -ForegroundColor Cyan
  npm run media:sync-questions -- --dry-run
  if ($LASTEXITCODE -ne 0) { Write-Host "Dry run failed. Nothing was uploaded." -ForegroundColor Red; exit 1 }

  if (-not $Upload) {
    Write-Host "Dry run OK. Re-run with -Upload to upload to bucket '$env:S3_BUCKET'." -ForegroundColor Green
    return
  }

  Write-Host "== Uploading to bucket '$env:S3_BUCKET' ==" -ForegroundColor Cyan
  npm run media:sync-questions
  if ($LASTEXITCODE -ne 0) { Write-Host "Upload failed. It is safe to re-run; finished files are skipped." -ForegroundColor Red; exit 1 }
  Write-Host "Done." -ForegroundColor Green
}
finally { Pop-Location }

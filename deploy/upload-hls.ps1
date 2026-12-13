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
param([switch]$Upload, [switch]$NoPause)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "Backend"
$log = Join-Path $PSScriptRoot "upload-hls.log"

function Finish([int]$code) {
  # Keep the window open so the result can be read (e.g. when started by double-click).
  if (-not $NoPause) { Read-Host "Press Enter to close" | Out-Null }
  exit $code
}

# Ask (in this window only) for anything not already in the environment.
# Secrets are typed hidden and kept only in this process; they are never printed or logged.
function Need([string]$name, [bool]$secret, [string]$default = "") {
  if ([Environment]::GetEnvironmentVariable($name)) { return }
  # Already defined in Backend/.env? (dotenv loads it inside the backend script; the value is not read here.)
  $envFile = Join-Path $backend ".env"
  if ((Test-Path $envFile) -and (Select-String -Path $envFile -Pattern "^\s*$name\s*=\s*\S" -Quiet)) { return }
  if ($secret) {
    $sec = Read-Host "$name (hidden)" -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    try { $val = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
  } else {
    $val = Read-Host "$name$(if ($default) { " [$default]" })"
    if (-not $val) { $val = $default }
  }
  if (-not $val) { Write-Host "$name is required." -ForegroundColor Red; Finish 1 }
  [Environment]::SetEnvironmentVariable($name, $val, "Process")
}

try {
  Need "S3_BUCKET" $false "eavto-media"
  Need "S3_ENDPOINT" $false
  Need "S3_REGION" $false
  Need "S3_FORCE_PATH_STYLE" $false "true"
  if ($Upload) {
    Need "S3_ACCESS_KEY_ID" $true
    Need "S3_SECRET_ACCESS_KEY" $true
  }
  if (-not $env:MEDIA_SIGNING_SECRET -and -not $env:QUESTION_HLS_SECRET) {
    $envFile = Join-Path $backend ".env"
    $inFile = (Test-Path $envFile) -and (Select-String -Path $envFile -Pattern "^\s*(MEDIA_SIGNING_SECRET|QUESTION_HLS_SECRET)\s*=\s*\S" -Quiet)
    if (-not $inFile) { Need "MEDIA_SIGNING_SECRET" $true }
  }

  if (-not (Test-Path (Join-Path $root "Data\hls"))) {
    Write-Host "Data\hls not found in $root" -ForegroundColor Red; Finish 1
  }

  Push-Location $backend
  try {
    Write-Host "== Dry run: validating packages and AES secret ==" -ForegroundColor Cyan
    npm run media:sync-questions -- --dry-run 2>&1 | Tee-Object -FilePath $log
    if ($LASTEXITCODE -ne 0) { Write-Host "Dry run failed. Nothing was uploaded. Log: $log" -ForegroundColor Red; Finish 1 }
    if (-not $Upload) {
      Write-Host "Dry run OK. Re-run with -Upload to upload to bucket '$env:S3_BUCKET'." -ForegroundColor Green
      Finish 0
    }
    Write-Host "== Uploading to bucket '$env:S3_BUCKET' ==" -ForegroundColor Cyan
    npm run media:sync-questions 2>&1 | Tee-Object -FilePath $log -Append
    if ($LASTEXITCODE -ne 0) { Write-Host "Upload failed. Safe to re-run; finished files are skipped. Log: $log" -ForegroundColor Red; Finish 1 }
    Write-Host "Done." -ForegroundColor Green
    Finish 0
  }
  finally { Pop-Location }
}
catch {
  Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
  Finish 1
}

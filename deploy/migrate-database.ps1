<#
.SYNOPSIS
  Copies a Postgres database to a new, EMPTY database (for example Neon US East 2 -> Neon Frankfurt).

.DESCRIPTION
  - Reads the two connection strings ONLY from environment variables; it never prints them.
  - The source is only read (pg_dump). Nothing is deleted or changed there.
  - Refuses to run when the target already has tables.
  - After restoring it compares exact row counts of every public table (and _prisma_migrations).
  - The dump file holds ALL data. It is written to %TEMP% and deleted at the end (-KeepDump to keep it).

  Needs PostgreSQL client tools (pg_dump, pg_restore, psql) of version 18 or newer on PATH
  (the Neon project is Postgres 18).

.EXAMPLE
  $env:SOURCE_DATABASE_URL = Read-Host "source URL"   # paste in the terminal; do not put it in a file
  $env:TARGET_DATABASE_URL = Read-Host "target URL"
  powershell -ExecutionPolicy Bypass -File deploy/migrate-database.ps1
#>
param([switch]$KeepDump)
$ErrorActionPreference = "Stop"

$source = $env:SOURCE_DATABASE_URL
$target = $env:TARGET_DATABASE_URL
if (-not $source -or -not $target) { throw "Set SOURCE_DATABASE_URL and TARGET_DATABASE_URL first." }
if ($source -eq $target) { throw "Source and target are the same database." }
foreach ($tool in "pg_dump", "pg_restore", "psql") {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool not found. Install PostgreSQL 18 client tools and add them to PATH." }
}

$countSql = @"
select table_name || ' ' || (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text
from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1;
"@

Write-Host "Checking that the target is empty..."
$existing = (psql $target -At -c "select count(*) from information_schema.tables where table_schema = 'public'").Trim()
if ($existing -ne "0") { throw "Target already has $existing table(s). Use a fresh, empty database." }

$dump = Join-Path $env:TEMP ("avtotest-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".dump")
try {
  Write-Host "Dumping source (read-only)..."
  pg_dump $source --format=custom --no-owner --no-acl --file $dump
  if ($LASTEXITCODE -ne 0) { throw "pg_dump failed." }
  Write-Host ("Dump size: {0:N1} MB" -f ((Get-Item $dump).Length / 1MB))

  Write-Host "Restoring into target..."
  pg_restore --dbname=$target --no-owner --no-acl --exit-on-error $dump
  if ($LASTEXITCODE -ne 0) { throw "pg_restore failed. The target may be partly filled: drop and recreate it before retrying." }

  Write-Host "Comparing row counts..."
  $a = psql $source -At -c $countSql
  $b = psql $target -At -c $countSql
  $diff = Compare-Object $a $b
  if ($diff) { $diff | Format-Table | Out-String | Write-Host; throw "Row counts differ. Do NOT switch the application." }
  Write-Host ("OK: {0} tables, identical row counts." -f @($a).Count)
} finally {
  if (-not $KeepDump -and (Test-Path $dump)) { Remove-Item $dump -Force; Write-Host "Dump file deleted." }
}

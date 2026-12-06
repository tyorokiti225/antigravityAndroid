$ErrorActionPreference = "SilentlyContinue"
$root = $PSScriptRoot
$cfgPath = Join-Path $root "config.json"
$port = 3563
if (Test-Path $cfgPath) {
  $cfg = Get-Content -Raw -Path $cfgPath | ConvertFrom-Json
  if ($cfg.port) { $port = [int]$cfg.port }
}

$stopped = 0
Get-CimInstance Win32_Process | Where-Object {
  $_.CommandLine -like "*run-bridge-daemon.ps1*"
} | ForEach-Object {
  Stop-Process -Id $_.ProcessId -Force
  $stopped++
}

Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
  Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
  $stopped++
}

Write-Host "[OK] Stopped $stopped bridge process(es) on port $port." -ForegroundColor Green

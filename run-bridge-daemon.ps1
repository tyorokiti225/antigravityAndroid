$ErrorActionPreference = "Continue"
$root = $PSScriptRoot
Set-Location -Path $root

$cfgPath = Join-Path $root "config.json"
if (-not (Test-Path $cfgPath)) {
  exit 1
}

$cfg = Get-Content -Raw -Path $cfgPath | ConvertFrom-Json
$port = if ($cfg.port) { [int]$cfg.port } else { 3563 }

$existing = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($existing) {
  exit 0
}

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
$nodeExe = if ($nodeCmd) { $nodeCmd.Source } else { "C:\Program Files\nodejs\node.exe" }
if (-not (Test-Path $nodeExe)) {
  exit 1
}

$logFile = Join-Path $env:TEMP "antigravity-bridge.log"

while ($true) {
  $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
  Add-Content -Path $logFile -Value "[$ts] Starting Antigravity Mobile Bridge on port $port..." -Encoding UTF8

  $stillBusy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $stillBusy) {
    & $nodeExe "src/server.js" >> $logFile 2>&1
    $exitCode = $LASTEXITCODE
    $tsEnd = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    Add-Content -Path $logFile -Value "[$tsEnd] Bridge exited with code $exitCode. Restarting in 3s..." -Encoding UTF8
  }
  Start-Sleep -Seconds 3
}

param(
  [string]$WorkspacePath = ".",
  [int]$Port = 9000,
  [switch]$ForceRestart
)

$ErrorActionPreference = "Stop"

function Test-CdpEndpoint {
  param([int]$CdpPort)
  try {
    $null = Invoke-RestMethod -Uri "http://127.0.0.1:$CdpPort/json" -TimeoutSec 2
    return $true
  } catch {
    return $false
  }
}

if (Test-CdpEndpoint -CdpPort $Port) {
  Write-Host "[OK] Antigravity CDP is already active at http://127.0.0.1:$Port/json" -ForegroundColor Green
  exit 0
}

$running = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match "Antigravity" }
if ($running) {
  if (-not $ForceRestart) {
    Write-Host "[WARN] Antigravity IDE is already running without CDP port $Port." -ForegroundColor Yellow
    Write-Host "Close all Antigravity IDE windows completely and run this script again," -ForegroundColor Yellow
    Write-Host "or run: .\start-ide-cdp.ps1 -ForceRestart" -ForegroundColor Cyan
    exit 1
  }
  Write-Host "[INFO] Stopping running Antigravity processes..." -ForegroundColor Cyan
  $running | Stop-Process -Force
  Start-Sleep -Seconds 2
}

$candidates = @(
  (Join-Path $env:LOCALAPPDATA "Programs\Antigravity IDE\Antigravity IDE.exe"),
  (Join-Path $env:LOCALAPPDATA "Programs\Antigravity\Antigravity.exe")
)

$exePath = $null
foreach ($p in $candidates) {
  if (Test-Path $p) {
    $exePath = $p
    break
  }
}

if (-not $exePath) {
  foreach ($cmdName in @("antigravity-ide", "antigravity")) {
    $cmd = Get-Command $cmdName -ErrorAction SilentlyContinue
    if ($cmd) {
      $exePath = $cmd.Source
      break
    }
  }
}

if (-not $exePath) {
  Write-Error "Antigravity executable not found. Please install Antigravity IDE or pass it manually."
  exit 1
}

$resolvedWorkspace = (Resolve-Path $WorkspacePath).Path
Write-Host "[INFO] Launching: $exePath" -ForegroundColor Cyan
Write-Host "[INFO] Workspace: $resolvedWorkspace" -ForegroundColor Cyan
Write-Host "[INFO] CDP Port:  $Port" -ForegroundColor Cyan

$outLog = Join-Path $env:TEMP "antigravity-ide-cdp.out.log"
$errLog = Join-Path $env:TEMP "antigravity-ide-cdp.err.log"
Start-Process -FilePath $exePath `
  -ArgumentList @("`"$resolvedWorkspace`"", "--remote-debugging-port=$Port") `
  -RedirectStandardOutput $outLog `
  -RedirectStandardError $errLog

$deadline = (Get-Date).AddSeconds(15)
while ((Get-Date) -lt $deadline) {
  if (Test-CdpEndpoint -CdpPort $Port) {
    Write-Host "[OK] CDP endpoint ready at http://127.0.0.1:$Port/json" -ForegroundColor Green
    exit 0
  }
  Start-Sleep -Milliseconds 500
}

Write-Host "[WARN] IDE launched, but http://127.0.0.1:$Port/json did not respond within 15s." -ForegroundColor Yellow
Write-Host "If an existing IDE instance remained open in the background, close all windows and retry." -ForegroundColor Yellow
exit 1

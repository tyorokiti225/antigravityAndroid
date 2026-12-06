$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

if (-not (Test-Path "config.json")) {
  Write-Host "[ERROR] config.json not found." -ForegroundColor Red
  Write-Host "Copy config.example.json to config.json and set a strong password." -ForegroundColor Yellow
  exit 1
}

if (-not (Test-Path "node_modules")) {
  Write-Host "[INFO] Installing dependencies (npm install)..." -ForegroundColor Cyan
  npm install
}

$cfg = Get-Content -Raw -Path "config.json" | ConvertFrom-Json
$port = if ($cfg.port) { $cfg.port } else { 3563 }

$tailscaleIp = $null
try {
  $tailscaleIp = (tailscale ip -4 2>$null | Select-Object -First 1)
} catch {}

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Antigravity Mobile Chat Bridge Server   " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Local URL:     http://127.0.0.1:$port" -ForegroundColor Green
if ($tailscaleIp) {
  Write-Host "  Tailscale URL: http://$($tailscaleIp.Trim()):$port" -ForegroundColor Green
} else {
  Write-Host "  Tailscale URL: (run 'tailscale ip -4' to check IP)" -ForegroundColor Yellow
}
Write-Host "  CDP Target:    http://$($cfg.cdpHost):$($cfg.cdpPort)" -ForegroundColor Gray
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

node src/server.js

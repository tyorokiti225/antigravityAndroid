param(
  [switch]$Uninstall,
  [switch]$NoStart
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$startupDir = [Environment]::GetFolderPath("Startup")
$shortcutPath = Join-Path $startupDir "AntigravityMobileBridge.lnk"
$vbsPath = Join-Path $root "start-bridge-bg.vbs"

if ($Uninstall) {
  if (Test-Path $shortcutPath) {
    Remove-Item -Path $shortcutPath -Force
    Write-Host "[OK] Removed startup shortcut: $shortcutPath" -ForegroundColor Green
  } else {
    Write-Host "[INFO] Startup shortcut not found: $shortcutPath" -ForegroundColor Yellow
  }
  exit 0
}

if (-not (Test-Path $vbsPath)) {
  Write-Error "Missing script: $vbsPath"
  exit 1
}

$wscriptExe = Join-Path $env:SystemRoot "System32\wscript.exe"
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut($shortcutPath)
$lnk.TargetPath = $wscriptExe
$lnk.Arguments = "`"$vbsPath`""
$lnk.WorkingDirectory = $root
$lnk.Description = "Antigravity Mobile Chat Bridge (Background)"
$lnk.Save()

Write-Host "[OK] Registered Windows Startup shortcut:" -ForegroundColor Green
Write-Host "     $shortcutPath"

if ($NoStart) {
  exit 0
}

# Restart background daemon cleanly so the latest code is active
$stopScript = Join-Path $root "stop-server.ps1"
if (Test-Path $stopScript) {
  powershell -NoProfile -ExecutionPolicy Bypass -File $stopScript | Out-Null
  Start-Sleep -Milliseconds 500
}

$launchCmd = "`"$wscriptExe`" `"$vbsPath`""
try {
  $cimRes = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
    CommandLine = $launchCmd
    CurrentDirectory = $root
  }
  if ($cimRes.ReturnValue -ne 0) {
    throw "Win32_Process.Create returned $($cimRes.ReturnValue)"
  }
} catch {
  Start-Process -FilePath $wscriptExe -ArgumentList "`"$vbsPath`"" -WorkingDirectory $root
}

$cfgPath = Join-Path $root "config.json"
$port = 3563
if (Test-Path $cfgPath) {
  $cfg = Get-Content -Raw -Path $cfgPath | ConvertFrom-Json
  if ($cfg.port) { $port = [int]$cfg.port }
}

$ready = $false
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Milliseconds 500
  try {
    $res = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/auth/status" -TimeoutSec 2
    if ($null -ne $res) {
      $ready = $true
      break
    }
  } catch {}
}

if ($ready) {
  Write-Host "[OK] Bridge daemon is running independently on port $port." -ForegroundColor Green
} else {
  Write-Warning "Daemon started, but http://127.0.0.1:$port/api/auth/status did not respond yet. Check $env:TEMP\antigravity-bridge.log"
  exit 1
}

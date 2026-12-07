param(
  [switch]$Pull
)

$ErrorActionPreference = "Continue"
$root = $PSScriptRoot
Set-Location -Path $root

$cfgPath = Join-Path $root "config.json"
$port = 3563
if (Test-Path $cfgPath) {
  try {
    $cfg = Get-Content -Raw -Path $cfgPath | ConvertFrom-Json
    if ($cfg.port) { $port = [int]$cfg.port }
  } catch {}
}

$logFile = Join-Path $env:TEMP "antigravity-bridge-restart.log"
$ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
Add-Content -Path $logFile -Value "[$ts] Restart requested (Pull=$Pull, Port=$port)" -Encoding UTF8

if ($Pull) {
  try {
    $pullOut = git pull origin main 2>&1 | Out-String
    Add-Content -Path $logFile -Value $pullOut -Encoding UTF8
  } catch {
    Add-Content -Path $logFile -Value "[WARN] git pull failed: $($_.Exception.Message)" -Encoding UTF8
  }
}

$stopScript = Join-Path $root "stop-server.ps1"
if (Test-Path $stopScript) {
  & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $stopScript | Out-Null
}

# Wait until the listening port is fully released so run-bridge-daemon.ps1 never exits early
for ($i = 0; $i -lt 25; $i++) {
  $busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $busy) { break }
  Start-Sleep -Milliseconds 250
}

$vbsPath = Join-Path $root "start-bridge-bg.vbs"
$wscriptExe = Join-Path $env:SystemRoot "System32\wscript.exe"

if (Test-Path $vbsPath) {
  $launchCmd = "`"$wscriptExe`" `"$vbsPath`""
  try {
    $res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
      CommandLine = $launchCmd
      CurrentDirectory = $root
    }
    if ($res.ReturnValue -ne 0) {
      throw "Win32_Process.Create returned $($res.ReturnValue)"
    }
  } catch {
    Start-Process -FilePath $wscriptExe -ArgumentList "`"$vbsPath`"" -WorkingDirectory $root
  }
} else {
  $startScript = Join-Path $root "start-server.ps1"
  Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoProfile", "-WindowStyle", "Hidden", "-ExecutionPolicy", "Bypass", "-File", $startScript) -WorkingDirectory $root
}

$tsEnd = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
Add-Content -Path $logFile -Value "[$tsEnd] Bridge relaunch triggered." -Encoding UTF8

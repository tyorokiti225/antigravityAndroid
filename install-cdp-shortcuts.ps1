param(
  [int]$Port = 9000,
  [switch]$Uninstall
)

# Adds (or removes) --remote-debugging-port=<Port> on every Antigravity IDE shortcut
# (Desktop, Start Menu, pinned Taskbar), so launching the IDE from an icon, or dragging a
# folder onto that icon, always opens it with CDP enabled.
$ErrorActionPreference = "Stop"
$flag = "--remote-debugging-port=$Port"
$sh = New-Object -ComObject WScript.Shell

$roots = @(
  [Environment]::GetFolderPath("Desktop"),
  [Environment]::GetFolderPath("CommonDesktopDirectory"),
  (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"),
  (Join-Path $env:ProgramData "Microsoft\Windows\Start Menu\Programs"),
  (Join-Path $env:APPDATA "Microsoft\Internet Explorer\Quick Launch\User Pinned")
)

$changed = 0
foreach ($root in $roots) {
  if (-not (Test-Path $root)) { continue }
  Get-ChildItem -Path $root -Recurse -Filter "*.lnk" -ErrorAction SilentlyContinue | ForEach-Object {
    try { $s = $sh.CreateShortcut($_.FullName) } catch { return }
    if ($s.TargetPath -notmatch 'Antigravity IDE\.exe$') { return }

    $args = ($s.Arguments -replace '--remote-debugging-port=\d+', '').Trim()
    if ($Uninstall) {
      $new = $args
    } else {
      $new = "$flag $args".Trim()
    }
    if ($new -eq $s.Arguments) { Write-Host "[SKIP] $($_.FullName)"; return }

    if (-not (Test-Path "$($_.FullName).bak")) { Copy-Item $_.FullName "$($_.FullName).bak" }
    $s.Arguments = $new
    try {
      $s.Save()
      $changed++
      Write-Host "[OK]   $($_.FullName)  Args: $new" -ForegroundColor Green
    } catch {
      Write-Host "[FAIL] $($_.FullName): $($_.Exception.Message)" -ForegroundColor Yellow
    }
  }
}
Write-Host "Updated $changed shortcut(s). Restart the IDE from one of them for it to take effect."

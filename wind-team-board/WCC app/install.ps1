# WCC app - install or update (Windows PowerShell 5+, no admin rights needed)
param([string]$Target = "", [switch]$Test, [switch]$NoShortcut)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$src  = Join-Path $here "app"
if (-not (Test-Path (Join-Path $src "app.html"))) { Write-Host "The 'app' folder next to this script is missing." -ForegroundColor Red; Read-Host "Press Enter to close"; exit 1 }
Write-Host ""
Write-Host "  WCC app - install or update" -ForegroundColor Green
Write-Host "  ---------------------------"
$ver = (Get-Content (Join-Path $src "VERSION") -ErrorAction SilentlyContinue | Select-Object -First 1)
Write-Host "  Version in this package: $ver"
Write-Host ""

# --- where? ---
if (-not $Target) {
  $def = Join-Path $env:LOCALAPPDATA "WCC app"
  Write-Host "  Where should the app live? Press Enter for:"
  Write-Host "     $def" -ForegroundColor Cyan
  Write-Host "  This must be a folder on YOUR OWN computer, never on the H: drive."
  Write-Host "  (Update: type the folder of your existing app. Your data stays there.)"
  $t = Read-Host "  Folder"
  if ([string]::IsNullOrWhiteSpace($t)) { $t = $def }
  $Target = $t.Trim('"')
}
if ($Target -match '^\\\\' -or $Target -match '^[hH]:' -or $Target -match 'wind-team-board') {
  Write-Host ""
  Write-Host "  WARNING: this folder is on the shared drive." -ForegroundColor Red
  Write-Host "  The app must live on YOUR OWN computer. The H: copy is the master that everyone installs from;"
  Write-Host "  if you work in it, the next update overwrites it (or it overwrites the main file for the team)."
  $go = Read-Host "  Install here anyway? (y/N)"
  if ($go -notmatch '^(y|yes)$') { Write-Host "  Cancelled. Run again and press Enter to use the suggested local folder."; Read-Host "  Press Enter to close"; exit 0 }
}
if (-not $Test) {
  $a = Read-Host "  Is this only a TEST install next to your real app? (y/N)"
  if ($a -match '^(y|yes)$') { $Test = $true }
}
$existing = (Test-Path (Join-Path $Target "data")) -or (Test-Path (Join-Path $Target "projects.json")) -or (Test-Path (Join-Path $Target "WindParkProjects.pyw"))
if ($existing) { Write-Host "  Found an existing app here: UPDATE mode. Your data is kept." -ForegroundColor Yellow }
else { Write-Host "  New install." }

# --- python (Anaconda from the Company Portal, Miniconda or a normal Python) ---
$py = $null
$cands = @()
foreach ($root in @($env:USERPROFILE, $env:LOCALAPPDATA, $env:ProgramData, "C:\")) {
  if ($root) { foreach ($n in @("anaconda3", "miniconda3", "Anaconda3", "Miniconda3")) { $cands += (Join-Path $root "$n\pythonw.exe") } }
}
$cands += @(Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python3*\pythonw.exe" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
foreach ($c in $cands) { if ($c -and (Test-Path $c)) { $py = $c; break } }
if (-not $py) { foreach ($n in @("pythonw.exe", "pyw.exe")) { $c = Get-Command $n -ErrorAction SilentlyContinue; if ($c -and $c.Source -notlike "*WindowsApps*") { $py = $c.Source; break } } }
if (-not $py) {
  Write-Host ""
  Write-Host "  Python was not found on this computer." -ForegroundColor Red
  Write-Host "  Open the Company Portal, install 'Anaconda' (it includes Python), then run this again."
  Read-Host "  Press Enter to close"; exit 1
}
Write-Host "  Using Python: $py"

# --- backup before touching anything ---
New-Item -ItemType Directory -Force -Path $Target | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
if ($existing) {
  $bk = Join-Path $Target ("data\backups\pre-update-" + $stamp)
  New-Item -ItemType Directory -Force -Path $bk | Out-Null
  foreach ($f in @("data\profile.json", "data\planning.json", "projects.json")) {
    $p = Join-Path $Target $f; if (Test-Path $p) { Copy-Item $p $bk -Force }
  }
  $cd = Join-Path $Target "data\countries"; if (Test-Path $cd) { Copy-Item $cd (Join-Path $bk "countries") -Recurse -Force }
  Write-Host "  Backup made: $bk"
}

# --- copy app files (never the data) ---
foreach ($f in Get-ChildItem $src -File) { Copy-Item $f.FullName (Join-Path $Target $f.Name) -Force }
if ($Test) { Set-Content -Path (Join-Path $Target "port.txt") -Value "8766" -Encoding ASCII }
elseif (Test-Path (Join-Path $Target "port.txt")) { }
New-Item -ItemType Directory -Force -Path (Join-Path $Target "data") | Out-Null

# --- shortcuts ---
if (-not $NoShortcut) {
  $base = "WCC app"; if ($Test) { $base = "WCC app (TEST)" }
  $name = $base; if ($ver) { $name = "$base v$ver" }
  $ws = New-Object -ComObject WScript.Shell
  $targets = @([Environment]::GetFolderPath("Desktop"), (Join-Path ([Environment]::GetFolderPath("Programs")) ""))
  foreach ($d in $targets) {
    # remove this app's earlier shortcuts (with or without a version number) so only one stays
    Get-ChildItem -LiteralPath $d -Filter "$base*.lnk" -ErrorAction SilentlyContinue | Where-Object { $_.BaseName -eq $base -or $_.BaseName -match ('^' + [regex]::Escape($base) + ' v[0-9][0-9.]*$') } | Remove-Item -Force -ErrorAction SilentlyContinue
    $lnk = $ws.CreateShortcut((Join-Path $d ($name + ".lnk")))
    $lnk.TargetPath = $py
    $lnk.Arguments = '"' + (Join-Path $Target "WindParkProjects.pyw") + '"'
    $lnk.WorkingDirectory = $Target
    $lnk.IconLocation = (Join-Path $Target "wcc-icon.ico")
    $lnk.Description = "WCC - Wind Park Projects"
    $lnk.Save()
  }
  Write-Host "  Shortcut '$name' created on the Desktop and in the Start menu."
  try { & "$env:SystemRoot\System32\ie4uinit.exe" -show } catch { }
  try { & "$env:SystemRoot\System32\ie4uinit.exe" -ClearIconCache } catch { }
}
Write-Host ""
Write-Host "  Done. Version $ver is in: $Target" -ForegroundColor Green
if ($existing) { Write-Host "  Close the app if it is open, wait about 20 seconds, then start it from the shortcut." }
else { Write-Host "  Start it from the shortcut. A short set-up wizard opens the first time." }
Read-Host "  Press Enter to close"

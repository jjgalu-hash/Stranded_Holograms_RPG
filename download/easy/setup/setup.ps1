# Finds Node.js, or gets it from nodejs.org into this folder, then starts the game. Nothing is installed on the rest of the computer.
param([switch]$Test)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot
$log = Join-Path $root 'run-log.txt'
$version = 'v26.15.1'
$sums = @{ 'win-x64' = 'b1ace379282a421fdd144e7b4b6870bec23daba268f8919e3405b307d7c5500e'; 'win-arm64' = '149eaec8839d431e279706dd85edb1d3405571a1f70b40cea217ee6500929ba4' }

function Clean([string]$t) { # the log is made to be sent to somebody, so no names of people, computers or folders
  foreach ($p in @(@($root, '[game folder]'), @($env:USERPROFILE, '[home]'), @($env:COMPUTERNAME, '[computer]'), @($env:USERNAME, '[name]'))) {
    if ($p[0] -and $p[0].Length -gt 2) { $t = [regex]::Replace($t, [regex]::Escape($p[0]), $p[1], 'IgnoreCase') }
  }
  return $t
}
function Note([string]$t) {
  try { [IO.File]::AppendAllText($log, ('{0}  {1}{2}' -f (Get-Date -Format 'HH:mm:ss'), (Clean $t), "`r`n")) } catch { }
}
function Tell([string]$t) { Write-Host $t; Note $t }
function NodeVersion([string]$exe) {
  try { $v = (& $exe --version 2>$null | Select-Object -First 1); if ($v -match '^v(\d+)\.\d+') { return $v } } catch { }
  return ''
}
function Good([string]$v) { return ($v -match '^v(\d+)\.') -and ([int]$Matches[1] -ge 22) }

try { if ((Test-Path $log) -and ((Get-Item $log).Length -gt 500000)) { Remove-Item $log } } catch { }
try { [IO.File]::AppendAllText($log, "`r`n===== " + (Get-Date -Format 'yyyy-MM-dd HH:mm') + " =====`r`n") } catch { Write-Host 'This folder does not let the game write files. Move it to your Documents or Desktop and start again.' }
Tell 'BigBangBuilder, easy start'
Note ("PowerShell $($PSVersionTable.PSVersion), processor $env:PROCESSOR_ARCHITECTURE $env:PROCESSOR_ARCHITEW6432")
try { $os = Get-CimInstance Win32_OperatingSystem; Note "$($os.Caption) $($os.Version)"; Get-CimInstance Win32_VideoController | ForEach-Object { Note "Graphics: $($_.Name), driver $($_.DriverVersion)" } } catch { Note 'Could not read the Windows version.' }

$local = Join-Path $root 'node'
$exe = Join-Path $local 'node.exe'
$node = ''
$places = @()
try { $places += (Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source } catch { }
if ($env:ProgramFiles) { $places += Join-Path $env:ProgramFiles 'nodejs\node.exe' }
$places += $exe
foreach ($p in $places) {
  if (-not $p -or -not (Test-Path $p)) { continue }
  $v = NodeVersion $p
  if (Good $v) { $node = $p; Tell "Node.js $v is here."; break }
  if ($v) { Tell "Node.js $v is too old for the game, which needs 22 or newer." } else { Note 'A Node.js that does not start was found.' }
}
if (-not $node) {
  $arch = 'win-x64'
  if ("$env:PROCESSOR_ARCHITECTURE $env:PROCESSOR_ARCHITEW6432" -match 'ARM64') { $arch = 'win-arm64' }
  Tell "Getting Node.js $version from nodejs.org, about 100 MB. This happens only once..."
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    New-Item -ItemType Directory -Force -Path $local | Out-Null
    $part = Join-Path $local 'node.part'
    Invoke-WebRequest -UseBasicParsing -Uri "https://nodejs.org/dist/$version/$arch/node.exe" -OutFile $part
    if ((Get-FileHash -Algorithm SHA256 $part).Hash -ne $sums[$arch]) { Remove-Item $part; throw 'The download is damaged or was changed on the way.' }
    Move-Item -Force $part $exe
    if ($Test) { Tell 'Node.js was downloaded and checked.'; exit 0 }
    $v = NodeVersion $exe
    if (-not (Good $v)) { throw 'It was downloaded but does not start.' }
    $node = $exe
    Tell "Node.js $v is ready."
  } catch {
    Tell "Node.js could not be set up: $($_.Exception.Message)"
    Tell 'Get the LTS version from https://nodejs.org yourself, install it, and start again.'
    exit 1
  }
}
$ErrorActionPreference = 'Continue'
& $node (Join-Path $PSScriptRoot 'easy.mjs')
Note "The game program ended with code $LASTEXITCODE."

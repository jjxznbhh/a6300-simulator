param([string]$Project = 'C:\Users\hyzla\a6300-simulator')
$ErrorActionPreference = 'Stop'
$Desktop = [Environment]::GetFolderPath('Desktop')
$LnkPath = Join-Path $Desktop 'a6300 DevDeck.lnk'
$exe = Join-Path $Project 'node_modules\electron\dist\electron.exe'
if (-not (Test-Path $exe)) { throw "electron.exe not found: $exe" }

$ws = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut($LnkPath)
$lnk.TargetPath = $exe
$lnk.Arguments = $Project
$lnk.WorkingDirectory = $Project
$lnk.IconLocation = "$exe,0"
$lnk.Description = 'Launch a6300 DevDeck'
$lnk.Save()
Write-Output "LNK_CREATED: $LnkPath"

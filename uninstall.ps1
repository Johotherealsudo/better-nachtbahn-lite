# Removes Better Nachtbahn and puts the game back exactly as it was. Lives in <game>\resources\app.
$ErrorActionPreference = 'Stop'; $ok = $false
try {
  $app = $PSScriptRoot; $exe = Join-Path (Split-Path (Split-Path $app)) 'NACHTBAHN.exe'
  if (-not (Test-Path -LiteralPath "$app\original.json") -or (Split-Path $app -Leaf) -ne 'app') { throw 'This is not an installed mod.' }
  if (Get-Process NACHTBAHN -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe }) { throw 'NACHTBAHN is running. Close it and try again.' }
  $was = Get-Content -LiteralPath "$app\original.json" -Raw | ConvertFrom-Json
  if ($was.switches -notmatch '^[01]{6}$') { throw 'The saved original values are damaged. Install the game again to get the original.' }
  $res = Split-Path $app; $kept = "$res\game.asar"
  if (Test-Path -LiteralPath $kept) { if (Test-Path -LiteralPath "$res\app.asar") { Remove-Item -LiteralPath $kept } else { Move-Item -LiteralPath $kept -Destination "$res\app.asar" } }
  $f = [IO.File]::Open($exe, 'Open', 'ReadWrite', 'None')
  try {
    # only written when the switches are still at the same place, so an updated exe is left alone
    $b = New-Object byte[] 34; [void]$f.Seek($was.offset - 34, 'Begin'); [void]$f.Read($b, 0, 34)
    if ([Text.Encoding]::ASCII.GetString($b, 0, 32) -ceq 'dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX') { $o = [Text.Encoding]::ASCII.GetBytes($was.switches); $f.Write($o, 0, $o.Length) }
  } finally { $f.Dispose() }
  $same = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash -eq $was.sha256
  # the SoundCloud login goes too; scores and settings of the game stay
  $login = "$env:APPDATA\nachtbahn\Partitions\soundcloud"; if (Test-Path -LiteralPath $login) { Remove-Item -LiteralPath $login -Recurse -Force }
  $lnk = "$([Environment]::GetFolderPath('Programs'))\Uninstall Better Nachtbahn.lnk"; if (Test-Path -LiteralPath $lnk) { Remove-Item -LiteralPath $lnk }
  $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\NachtbahnMod'; if (Test-Path $key) { Remove-Item $key }
  Set-Location $env:TEMP; Remove-Item -LiteralPath $app -Recurse -Force
  Write-Host 'The mod is gone.' -ForegroundColor Green
  if ($same) { Write-Host 'NACHTBAHN.exe is the original again, byte for byte.' } else { Write-Host 'NACHTBAHN.exe has changed since the installation, probably by a game update.' }
  $ok = $true
}
catch { Write-Host "Not removed: $($_.Exception.Message)" -ForegroundColor Red }
if ($ok) { Start-Sleep 3 } elseif ([Environment]::UserInteractive -and -not $env:NACHTBAHN_MOD_TEST) { Read-Host 'Press Enter to close' | Out-Null }

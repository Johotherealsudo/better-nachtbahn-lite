# Better Nachtbahn installer (unofficial).
#   irm https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn/main/install.ps1 | iex
# What it does: puts the mod into <game>\resources\app, renames the game's app.asar to game.asar next to it, and flips
# three switches (3 bytes) inside NACHTBAHN.exe, so the game loads that folder. uninstall.ps1 undoes all of it.
# The game is found by itself, installed or unpacked from the ZIP into Downloads, Desktop or Documents; another place can be given with $env:NACHTBAHN_PATH.
& {
  $ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
  $repo = 'Johotherealsudo/better-nachtbahn'; $temp = $null
  try {
    # ---- find the game ----
    $places = @($env:NACHTBAHN_PATH)
    if (-not $env:NACHTBAHN_PATH -and -not $env:NACHTBAHN_MOD_TEST_FOLDER) {
      foreach ($k in 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*') {
        Get-ItemProperty $k -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like 'NACHTBAHN*' -and $_.PSChildName -ne 'NachtbahnMod' -and $_.UninstallString } |
          ForEach-Object { if ($_.UninstallString -match '^"?([^"]+)\\[^\\"]+\.exe') { $places += $Matches[1] } }
      }
      $places += "$env:LOCALAPPDATA\Programs\NACHTBAHN"
      $places += @(Get-ChildItem "$env:APPDATA\itch\apps" -Directory -Filter 'nachtbahn*' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
    }
    $isGame = { $_ -and (Test-Path -LiteralPath "$_\NACHTBAHN.exe") -and ((Test-Path -LiteralPath "$_\resources\app.asar") -or (Test-Path -LiteralPath "$_\resources\game.asar")) }
    $game = $places | Where-Object $isGame | Select-Object -First 1
    $zip = $null
    if (-not $game -and -not $env:NACHTBAHN_PATH) {
      # not installed, so probably unpacked from the ZIP: the open game shows where, else the usual folders are searched, the newest first
      $places = @(Get-Process NACHTBAHN -ErrorAction SilentlyContinue | Where-Object { $_.Path -and -not $env:NACHTBAHN_MOD_TEST_FOLDER } | ForEach-Object { Split-Path $_.Path })
      $folders = if ($env:NACHTBAHN_MOD_TEST_FOLDER) { @($env:NACHTBAHN_MOD_TEST_FOLDER) } else {
        @((New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path, [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('MyDocuments'))
      }
      $folders = @($folders | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -Unique)
      $places += @($folders | ForEach-Object { Get-ChildItem -LiteralPath $_ -Filter NACHTBAHN.exe -File -Recurse -Depth 3 -ErrorAction SilentlyContinue } | Sort-Object CreationTime -Descending | ForEach-Object { $_.DirectoryName })
      $game = $places | Where-Object $isGame | Select-Object -First 1
      if (-not $game) { $zip = $folders | ForEach-Object { Get-ChildItem -LiteralPath $_ -Filter 'nachtbahn*windows*.zip' -File -ErrorAction SilentlyContinue } | Select-Object -First 1 }
    }
    if ($zip) { throw "The game is still packed. Right click on $($zip.FullName), choose Extract All, then run this again." }
    if (-not $game) { throw 'NACHTBAHN was not found. Install it or unpack its ZIP in Downloads first, or set $env:NACHTBAHN_PATH to its folder, then run this again.' }
    $game = (Resolve-Path -LiteralPath $game).ProviderPath; $exe = "$game\NACHTBAHN.exe"; $app = "$game\resources\app"
    Write-Host "Game: $game"
    if (Get-Process NACHTBAHN -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe }) { throw 'NACHTBAHN is running. Close it and run this again.' }
    if ((Test-Path -LiteralPath $app) -and -not (Test-Path -LiteralPath "$app\original.json")) { throw "$app exists and is not from this mod." }

    # ---- get the mod ----
    if ($PSScriptRoot -and (Test-Path -LiteralPath "$PSScriptRoot\mod\main.cjs")) { $src = $PSScriptRoot }
    else {
      Write-Host 'Downloading the mod...'
      [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      $temp = Join-Path ([IO.Path]::GetTempPath()) ('better-nachtbahn-' + [guid]::NewGuid().ToString('N')); New-Item -ItemType Directory $temp | Out-Null
      Invoke-WebRequest "https://github.com/$repo/archive/refs/heads/main.zip" -OutFile "$temp\mod.zip" -UseBasicParsing
      Expand-Archive -LiteralPath "$temp\mod.zip" -DestinationPath $temp
      $src = (Get-ChildItem -LiteralPath $temp -Directory | Select-Object -First 1).FullName
    }

    # ---- find the switches in the exe ("fuses", documented by Electron) ----
    $bytes = [IO.File]::ReadAllBytes($exe); $text = [Text.Encoding]::GetEncoding(28591).GetString($bytes); $mark = 'dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX'
    $at = $text.IndexOf($mark, [StringComparison]::Ordinal)
    if ($at -lt 0 -or $text.IndexOf($mark, $at + 1, [StringComparison]::Ordinal) -ge 0 -or $bytes[$at + 32] -ne 1 -or $bytes[$at + 33] -lt 6) { throw 'This version of NACHTBAHN is not supported.' }
    $first = $at + 34; $now = $text.Substring($first, 6); if ($now -notmatch '^[01]{6}$') { throw 'This version of NACHTBAHN is not supported.' }
    $text = $null
    # what the exe was like before the first installation; kept when the mod is installed again
    $old = if (Test-Path -LiteralPath "$app\original.json") { Get-Content -LiteralPath "$app\original.json" -Raw | ConvertFrom-Json }
    if ($old -and $now -ne $old.switches -and $old.offset -eq $first) { $original = @{ offset = $first; switches = $old.switches; sha256 = $old.sha256 } }
    else { $original = @{ offset = $first; switches = $now; sha256 = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash } }
    $bytes = $null

    # ---- install ----
    $new = "$game\resources\app.new"; if (Test-Path -LiteralPath $new) { Remove-Item -LiteralPath $new -Recurse -Force }
    Copy-Item -LiteralPath "$src\mod" -Destination $new -Recurse; Copy-Item -LiteralPath "$src\uninstall.ps1" -Destination $new
    $original | ConvertTo-Json | Set-Content -LiteralPath "$new\original.json" -Encoding ASCII
    if (Test-Path -LiteralPath $app) { Remove-Item -LiteralPath $app -Recurse -Force }
    Move-Item -LiteralPath $new -Destination $app
    # 1 = keep login cookies encrypted, 4 = accept a changed game folder, 5 = look for resources\app
    $f = [IO.File]::Open($exe, 'Open', 'ReadWrite', 'None')
    try { foreach ($s in @(1, '1'), @(4, '0'), @(5, '0')) { [void]$f.Seek($first + $s[0], 'Begin'); $f.WriteByte([byte][char]$s[1]) } } finally { $f.Dispose() }
    # Electron takes app.asar before the folder app, so the game's file gets another name. After a game update the new one counts.
    $asar = "$game\resources\app.asar"; if (Test-Path -LiteralPath $asar) { Move-Item -LiteralPath $asar -Destination "$game\resources\game.asar" -Force }

    if ($env:NACHTBAHN_MOD_TEST) { Write-Host 'Done, without entries in Windows.'; return }
    # ---- one click to remove it: Start menu and Windows' list of installed apps ----
    $run = "-NoProfile -ExecutionPolicy Bypass -File `"$app\uninstall.ps1`""; $ps = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
    $l = (New-Object -ComObject WScript.Shell).CreateShortcut("$([Environment]::GetFolderPath('Programs'))\Uninstall Better Nachtbahn.lnk")
    $l.TargetPath = $ps; $l.Arguments = $run; $l.IconLocation = "$exe,0"; $l.Save()
    # the mod's name before 2.1.2
    $was = "$([Environment]::GetFolderPath('Programs'))\Uninstall NACHTBAHN Mod.lnk"; if (Test-Path -LiteralPath $was) { Remove-Item -LiteralPath $was }
    $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\NachtbahnMod'; New-Item $key -Force | Out-Null
    $v = @{ DisplayName = 'Better Nachtbahn (unofficial)'; DisplayVersion = (Get-Content -LiteralPath "$app\package.json" -Raw | ConvertFrom-Json).version; Publisher = 'Johotherealsudo'; DisplayIcon = "$exe,0"; UninstallString = "`"$ps`" $run" }
    foreach ($n in $v.Keys) { Set-ItemProperty $key $n $v[$n] }; foreach ($n in 'NoModify', 'NoRepair') { Set-ItemProperty $key $n 1 -Type DWord }
    Write-Host 'Done. Start NACHTBAHN as always, the mod is in it.' -ForegroundColor Green
    Write-Host 'To remove it: Start menu, "Uninstall Better Nachtbahn".'
  }
  catch { Write-Host "Not installed: $($_.Exception.Message)" -ForegroundColor Red }
  finally { if ($temp -and (Test-Path -LiteralPath $temp)) { Remove-Item -LiteralPath $temp -Recurse -Force } }
}

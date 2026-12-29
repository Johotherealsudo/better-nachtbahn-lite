# Better Nachtbahn: waits until the game has closed, runs the installer next to this file and opens the game again. Started by update.cjs from a folder of its own.
$job = Get-Content -LiteralPath "$PSScriptRoot\job.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$open = { @(Get-Process -Name ([IO.Path]::GetFileNameWithoutExtension($job.exe)) -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $job.exe }).Count }
for ($i = 0; $i -lt 60 -and (& $open); $i++) { Start-Sleep -Milliseconds 500 }
# still open: something keeps the game, so nothing is touched
if (-not (& $open)) {
  $env:NACHTBAHN_PATH = Split-Path $job.exe
  try { & "$PSScriptRoot\install.ps1" *> "$PSScriptRoot\log.txt" } catch { }
  $start = @{ FilePath = $job.exe; WorkingDirectory = $env:NACHTBAHN_PATH }; if ($job.args) { $start.ArgumentList = $job.args }
  Start-Process @start
}

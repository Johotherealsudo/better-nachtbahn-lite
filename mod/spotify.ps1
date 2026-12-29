# Better Nachtbahn: tells the game what the Spotify app on this PC is playing, and presses its buttons.
# It asks Windows (the same media controls as on the lock screen), so it needs no login and never talks to Spotify's servers.
# One line of JSON out for every change, one word in for every button. It ends by itself when the game closes.
# Spotify's own app, from its website or the Microsoft Store, and Spotifast; the one that plays comes first.
param([string]$App = 'Spotif*')
$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = [WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-For($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); if (-not $t.Wait(3000)) { throw 'slow' }; $t.Result }
$Manager = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$Props = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$Stream = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
$Mode = [Windows.Media.MediaPlaybackAutoRepeatMode, Windows.Media, ContentType = WindowsRuntime]
$asStream = [IO.WindowsRuntimeStreamExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsStreamForRead' -and $_.GetParameters().Count -eq 1 } | Select-Object -First 1
function Say($x) { [Console]::Out.WriteLine((ConvertTo-Json $x -Compress)); [Console]::Out.Flush() }
function Picture($thumb) {
  if (-not $thumb) { return '' }
  $s = Wait-For ($thumb.OpenReadAsync()) $Stream
  try {
    $n = $asStream.Invoke($null, @($s)); $m = New-Object IO.MemoryStream; $n.CopyTo($m); $n.Dispose()
    if ($m.Length -lt 100 -or $m.Length -gt 3000000) { '' } else { [Convert]::ToBase64String($m.ToArray()) }
  } finally { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($s) }
}
$in = New-Object IO.StreamReader ([Console]::OpenStandardInput()); $next = $in.ReadLineAsync()
$mgr = Wait-For ($Manager::RequestAsync()) $Manager
$said = ''; $song = ''; $art = ''; $looks = 0
while ($true) {
  $word = $null
  if ($next.Wait(250)) { $word = $next.Result; if ($null -eq $word) { break }; $next = $in.ReadLineAsync() }
  try {
    $s = $mgr.GetSessions() | Where-Object { $_.SourceAppUserModelId -like $App } | Sort-Object { "$($_.GetPlaybackInfo().PlaybackStatus)" -ne 'Playing' } | Select-Object -First 1
    if (-not $s) { if ($said -ne 'none') { $said = 'none'; $song = ''; $art = ''; Say @{ none = $true } }; continue }
    $info = $s.GetPlaybackInfo(); $line = $s.GetTimelineProperties()
    if ($word) {
      $w = $word.Split(' ')
      switch ($w[0]) {
        'play' { [void](Wait-For ($s.TryTogglePlayPauseAsync()) ([bool])) }
        'pause' { [void](Wait-For ($s.TryPauseAsync()) ([bool])) }
        'next' { [void](Wait-For ($s.TrySkipNextAsync()) ([bool])) }
        'prev' { [void](Wait-For ($s.TrySkipPreviousAsync()) ([bool])) }
        'shuffle' { [void](Wait-For ($s.TryChangeShuffleActiveAsync(-not $info.IsShuffleActive)) ([bool])) }
        'repeat' { $to = switch ("$($info.AutoRepeatMode)") { 'List' { 'Track' } 'Track' { 'None' } default { 'List' } }; [void](Wait-For ($s.TryChangeAutoRepeatModeAsync($Mode::$to)) ([bool])) }
        'seek' { $k = [double]::Parse($w[1], [Globalization.CultureInfo]::InvariantCulture); [void](Wait-For ($s.TryChangePlaybackPositionAsync([long]($line.EndTime.Ticks * $k))) ([bool])) }
      }
      $info = $s.GetPlaybackInfo(); $line = $s.GetTimelineProperties()
    }
    $p = Wait-For ($s.TryGetMediaPropertiesAsync()) $Props; $plays = "$($info.PlaybackStatus)" -eq 'Playing'
    # Windows notes the position only now and then; the time since then is added
    $pos = $line.Position.TotalSeconds; if ($plays) { $since = ([DateTimeOffset]::UtcNow - $line.LastUpdatedTime).TotalSeconds; if ($since -gt 0 -and $since -lt 86400) { $pos += $since } }
    $dur = $line.EndTime.TotalSeconds; if ($dur -gt 0 -and $pos -gt $dur) { $pos = $dur }
    $repeat = switch ("$($info.AutoRepeatMode)") { 'Track' { 'one' } 'List' { 'all' } default { '' } }
    $out = [ordered]@{ title = "$($p.Title)"; artist = "$($p.Artist)"; paused = -not $plays; pos = [math]::Floor($pos); dur = [math]::Floor($dur); shuffle = [bool]$info.IsShuffleActive; repeat = $repeat; canShuffle = [bool]$info.Controls.IsShuffleEnabled; canRepeat = [bool]$info.Controls.IsRepeatEnabled }
    # the picture comes a moment after the title, so it is looked at a few times
    $id = $out.title + '|' + $out.artist; if ($id -ne $song) { $song = $id; $looks = 12 }
    if ($looks -gt 0) { $looks--; $a = Picture $p.Thumbnail; if ($a -ne $art) { $art = $a; Say @{ art = $a } } }
    $key = ConvertTo-Json $out -Compress; if ($key -ne $said) { $said = $key; Say $out }
  } catch { [Console]::Error.WriteLine($_.Exception.Message); Start-Sleep -Milliseconds 250 }
}

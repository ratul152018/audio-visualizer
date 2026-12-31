$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and
    $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(2000) | Out-Null
    if ($netTask.IsCompleted -and -not $netTask.IsFaulted) {
        return $netTask.Result
    }
    return $null
}

[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

while ($true) {
    try {
        if (-not $mgr) {
            $mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
        }

        $sess = $null
        if ($mgr) {
            # Prefer an actively playing session if multiple apps have media sessions
            $sessions = $mgr.GetSessions()
            foreach ($s in $sessions) {
                $pb = $s.GetPlaybackInfo()
                if ($pb -and $pb.PlaybackStatus.ToString() -eq 'Playing') {
                    $sess = $s
                    break
                }
            }
            if (-not $sess) {
                $sess = $mgr.GetCurrentSession()
            }
        }

        if ($sess) {
            $props = Await ($sess.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
            $tl = $sess.GetTimelineProperties()
            $pb = $sess.GetPlaybackInfo()

            $lastUpdatedMs = 0
            try {
                if ($tl -and $tl.LastUpdatedTime) {
                    $lastUpdatedMs = ([DateTimeOffset]$tl.LastUpdatedTime).ToUnixTimeMilliseconds()
                }
            } catch {}

            $payload = [PSCustomObject]@{
                active        = $true
                title         = if ($props) { $props.Title } else { "" }
                artist        = if ($props) { $props.Artist } else { "" }
                status        = if ($pb) { $pb.PlaybackStatus.ToString() } else { "Unknown" }
                positionSec   = if ($tl) { [math]::Round($tl.Position.TotalSeconds, 3) } else { 0 }
                durationSec   = if ($tl) { [math]::Round($tl.EndTime.TotalSeconds, 3) } else { 0 }
                lastUpdatedMs = $lastUpdatedMs
                serverNowMs   = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                source        = $sess.SourceAppUserModelId
            }
            [Console]::Out.WriteLine(($payload | ConvertTo-Json -Compress))
        } else {
            [Console]::Out.WriteLine('{"active":false}')
        }
        [Console]::Out.Flush()
    } catch {
        [Console]::Out.WriteLine('{"active":false}')
        [Console]::Out.Flush()
    }

    Start-Sleep -Milliseconds 650
}

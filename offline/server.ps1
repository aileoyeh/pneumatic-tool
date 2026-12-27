# Serves tool.html at http://localhost:<port>/ for this PC only. Needs no install and no internet.
param([int]$Port = 8123, [switch]$NoBrowser)
$file = Join-Path $PSScriptRoot 'tool.html'
if (-not (Test-Path -LiteralPath $file)) { Write-Host 'tool.html not found. Unzip all files first.'; if (-not $NoBrowser) { Read-Host 'Press Enter' }; exit 1 }
$srv = $null
foreach ($p in $Port..($Port + 9)) {
  try { $srv = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p); $srv.Start(); $Port = $p; break } catch { $srv = $null }
}
if (-not $srv) { Write-Host 'No free port.'; exit 1 }
$url = "http://localhost:$Port/"
Write-Host "Running at $url   Keep this window open. Close it to stop."
if (-not $NoBrowser) { Start-Process $url }
while ($true) {
  $c = $srv.AcceptTcpClient()
  try {
    $c.ReceiveTimeout = 3000; $c.SendTimeout = 10000
    $s = $c.GetStream(); $r = New-Object System.IO.StreamReader($s)
    $line = $r.ReadLine(); while ($true) { $h = $r.ReadLine(); if ([string]::IsNullOrEmpty($h)) { break } }
    if ($line -match '^GET /(\?\S*)? HTTP') { $body = [System.IO.File]::ReadAllBytes($file); $st = '200 OK' } else { $body = New-Object byte[] 0; $st = '404 Not Found' }
    $head = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $st`r`nContent-Type: text/html; charset=utf-8`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n")
    $s.Write($head, 0, $head.Length); if ($body.Length) { $s.Write($body, 0, $body.Length) }; $s.Flush()
  } catch { } finally { $c.Close() }
}

# Serves tool.html at http://localhost:<port>/ for this PC only. Needs no install.
# If token.txt (Notion integration secret) is beside this file, it also reads the five back-end databases for the tool (read only).
param([int]$Port = 8123, [switch]$NoBrowser)
$file = Join-Path $PSScriptRoot 'tool.html'
$tok = Join-Path $PSScriptRoot 'token.txt'
if (-not (Test-Path -LiteralPath $file)) { Write-Host 'tool.html not found. Unzip all files first.'; if (-not $NoBrowser) { Read-Host 'Press Enter' }; exit 1 }
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
$srv = $null
foreach ($p in $Port..($Port + 9)) {
  try { $srv = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p); $srv.Start(); $Port = $p; break } catch { $srv = $null }
}
if (-not $srv) { Write-Host 'No free port.'; exit 1 }
function Get-Token { if (Test-Path -LiteralPath $tok) { return ([string](Get-Content -LiteralPath $tok -TotalCount 1)).Trim([char]0xFEFF, ' ', "`t", '"') } return '' }
function Send-Web($method, $uri, $body, $auth) {
  $q = [Net.HttpWebRequest][Net.WebRequest]::Create($uri); $q.Method = $method; $q.Timeout = 60000; $q.UserAgent = 'pneumatic-tool'
  if ($q.Proxy) { $q.Proxy.Credentials = [Net.CredentialCache]::DefaultNetworkCredentials }
  if ($auth) { $q.Headers.Add('Authorization', "Bearer $auth"); $q.Headers.Add('Notion-Version', '2022-06-28') } else { $q.AllowAutoRedirect = $false }
  if ($method -eq 'POST') { $b = [Text.Encoding]::UTF8.GetBytes($body); $q.ContentType = 'application/json'; $q.ContentLength = $b.Length; $w = $q.GetRequestStream(); $w.Write($b, 0, $b.Length); $w.Close() }
  $a = $null
  try { $a = $q.GetResponse() } catch { $e = $_.Exception; while ($e -and -not ($e -is [Net.WebException])) { $e = $e.InnerException }; if ($e -and $e.Response) { $a = $e.Response } else { return @(502, (New-Object byte[] 0)) } }
  $m = New-Object IO.MemoryStream; $a.GetResponseStream().CopyTo($m); $code = [int]$a.StatusCode; $a.Close()
  return @($code, $m.ToArray())
}
$db = '43662288bc13812c9faec89256024891|43662288bc138186914ee218533d738b|43662288bc13817b9193de9f72f50c3b|43662288bc1381999c38f66a65580bf3|44462288bc13818482b1d4dfe4069126'
$url = "http://localhost:$Port/"
Write-Host "Running at $url   Keep this window open. Close it to stop."
if (Get-Token) { Write-Host 'Notion: token.txt found.' } else { Write-Host 'Notion: no token.txt (optional).' }
if (-not $NoBrowser) { Start-Process $url }
while ($true) {
  $c = $srv.AcceptTcpClient()
  try {
    $c.ReceiveTimeout = 3000; $c.SendTimeout = 10000
    $s = $c.GetStream(); $r = New-Object System.IO.StreamReader($s)
    $line = $r.ReadLine(); $len = 0; $own = $false; $hostOk = $false
    while ($true) {
      $h = $r.ReadLine(); if ([string]::IsNullOrEmpty($h)) { break }
      if ($h -match '^Content-Length:\s*(\d+)') { $len = [int]$Matches[1] }
      elseif ($h -match '^X-PT:\s*1\s*$') { $own = $true }
      elseif ($h -match "^Host:\s*(localhost|127\.0\.0\.1):$Port\s*$") { $hostOk = $true }
    }
    $st = '404 Not Found'; $type = 'application/json'; $body = New-Object byte[] 0
    # Only this tool may call /api/: other web sites cannot send X-PT (no CORS answer) and must use the right Host.
    if ($line -match '^GET /(\?\S*)? HTTP') { $body = [System.IO.File]::ReadAllBytes($file); $st = '200 OK'; $type = 'text/html; charset=utf-8' }
    elseif ($line -match '^(GET|POST) /api/(\S+) HTTP' -and $own -and $hostOk) {
      $method = $Matches[1]; $path = $Matches[2]; $key = Get-Token; $res = $null
      if ($path -eq 'ping') { $st = '200 OK'; $body = [Text.Encoding]::ASCII.GetBytes('{"ok":1,"token":' + $(if ($key) { 'true' } else { 'false' }) + '}') }
      elseif ($method -eq 'POST' -and $key -and $len -lt 5000 -and $path -match "^notion/databases/($db)/query$") {
        $buf = New-Object char[] $len; $n = 0; while ($n -lt $len) { $k = $r.Read($buf, $n, $len - $n); if ($k -le 0) { break }; $n += $k }
        $res = Send-Web 'POST' ('https://api.notion.com/v1/' + $path.Substring(7)) (-join $buf[0..($n - 1)]) $key
      }
      elseif ($method -eq 'GET' -and $key -and $path -match '^notion/blocks/[0-9a-f-]{32,36}/children\?[\w=&-]*$') { $res = Send-Web 'GET' ('https://api.notion.com/v1/' + $path.Substring(7)) '' $key }
      elseif ($method -eq 'GET' -and $key -and $path -match '^file\?u=(\S+)$') {
        $u = $null; if ([Uri]::TryCreate([Uri]::UnescapeDataString($Matches[1]), [UriKind]::Absolute, [ref]$u) -and $u.Scheme -eq 'https' -and $u.Host -match '(^|\.)(amazonaws\.com|notion\.so|notion-static\.com|notionusercontent\.com)$') { $res = Send-Web 'GET' $u.AbsoluteUri '' $null } else { $st = '403 Forbidden' }
      }
      if ($res) { $st = "$($res[0]) X"; $body = $res[1] }
    }
    $head = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $st`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nX-Content-Type-Options: nosniff`r`nConnection: close`r`n`r`n")
    $s.Write($head, 0, $head.Length); if ($body.Length) { $s.Write($body, 0, $body.Length) }; $s.Flush()
  } catch { } finally { $c.Close() }
}

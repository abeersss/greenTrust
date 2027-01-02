# Lists every TCP connection owned by the running GreenTrust app (python serving gtcc).
# Expected result while the app runs: only 127.0.0.1 listeners/connections, nothing remote.
# Usage (PowerShell, from the project folder, while `python -m gtcc serve` is running):
#   powershell -ExecutionPolicy Bypass -File scripts\check-connections.ps1
$procs = Get-CimInstance Win32_Process -Filter "Name like 'python%'" | Where-Object { $_.CommandLine -match 'gtcc' }
if (-not $procs) { Write-Host "GreenTrust app is not running." -ForegroundColor Yellow; exit 1 }
$conns = Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $procs.ProcessId -contains $_.OwningProcess }
$conns | Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, State | Format-Table -AutoSize
$remote = $conns | Where-Object { $_.RemoteAddress -notin @('127.0.0.1', '::1', '0.0.0.0', '::') }
if ($remote) { Write-Host "NON-LOOPBACK CONNECTIONS FOUND" -ForegroundColor Red; exit 2 }
Write-Host "OK: only loopback connections." -ForegroundColor Green

# OPTIONAL, run as Administrator. Adds a Windows Firewall rule that blocks ALL outbound traffic
# from the Python interpreter that runs the app, proving the demo works with no network at all.
# Loopback (127.0.0.1) is not affected by Windows Firewall, so the browser UI keeps working.
#   powershell -ExecutionPolicy Bypass -File scripts\block-outbound.ps1          # add rule
#   powershell -ExecutionPolicy Bypass -File scripts\block-outbound.ps1 -Remove  # remove rule
param([switch]$Remove)
$name = "GreenTrust demo - block python outbound"
if ($Remove) { Remove-NetFirewallRule -DisplayName $name -ErrorAction SilentlyContinue; Write-Host "Rule removed."; exit 0 }
$py = (Get-Command python).Source
New-NetFirewallRule -DisplayName $name -Direction Outbound -Program $py -Action Block | Out-Null
Write-Host "Outbound traffic blocked for $py. Remove later with -Remove."

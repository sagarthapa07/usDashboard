# Donor service ko Windows ke saath apne aap chalu karta hai (reboot ke baad bhi).
# Server par PowerShell "Run as administrator" me, isi folder se:   .\install-windows.ps1
# Hatana ho to:                                                     .\install-windows.ps1 -Remove
param([switch]$Remove, [switch]$Check)

$ErrorActionPreference = 'Stop'
$name = 'GrantsforUS Donor Service'
$here = $PSScriptRoot

if ($Remove) {
  Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
  Unregister-ScheduledTask -TaskName $name -Confirm:$false
  Write-Host 'Removed.'
  return
}

# 1. Zaroori cheezein hain ya nahi
$node = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $node) { throw 'Node.js nahi mila. https://nodejs.org se LTS version install karke nayi PowerShell window kholo.' }
$version = [version]((& $node.Source --version).TrimStart('v'))
if ($version -lt [version]'22.13.0') { throw "Node.js $version purana hai, 22.13 ya naya chahiye." }
if (-not (Test-Path "$here\.env")) { throw '.env file nahi mili. .env.example ko .env naam se copy karo.' }
if (-not (Test-Path "$here\data\donors.db")) { throw 'data\donors.db nahi mili. Ise bhi copy karna zaroori hai.' }

# 2. Kam adhikaar wale Windows account se chalega, sirf data aur logs me likh sakta hai
$account = 'NT AUTHORITY\LOCAL SERVICE'
$action = New-ScheduledTaskAction -Execute $node.Source -Argument '--no-warnings src\server.mjs' -WorkingDirectory $here
$trigger = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) `
  -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $account -LogonType ServiceAccount
if ($Check) { Write-Host "Check OK: Node $version, files found."; return }

New-Item -ItemType Directory -Force "$here\logs" | Out-Null
icacls $here /grant "${account}:(OI)(CI)RX" /T /Q | Out-Null
icacls "$here\data" /grant "${account}:(OI)(CI)M" /T /Q | Out-Null
icacls "$here\logs" /grant "${account}:(OI)(CI)M" /T /Q | Out-Null

# 3. Chalu karo aur dekho ki jawab aa raha hai
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
Start-ScheduledTask -TaskName $name

for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 2
  try {
    $health = Invoke-RestMethod 'http://127.0.0.1:4300/api/health' -TimeoutSec 5
    Write-Host "Chal gaya: $($health.donors) donors."
    Write-Host 'Ab website par kholo: https://newdesign.grantsforus.app/donor-api/health'
    return
  } catch { }
}
throw "Service shuru nahi hui. Wajah yahan dekho: $here\logs\service.log"

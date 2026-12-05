# Run locally in an interactive PowerShell terminal, not through a recorded remote shell.
$ErrorActionPreference = 'Stop'
$old = [Environment]::GetEnvironmentVariable('COINGECKO_API_KEY','Process')
$secret = Read-Host 'CoinGecko Analyst API key (hidden input)' -AsSecureString
try {
    $env:COINGECKO_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
    Push-Location $PSScriptRoot
    try { node analyst-capture.mjs; if ($LASTEXITCODE -ne 0) { throw 'Analyst capture failed' } }
    finally { Pop-Location }
}
finally {
    [Environment]::SetEnvironmentVariable('COINGECKO_API_KEY',$old,'Process')
    $secret.Dispose()
}

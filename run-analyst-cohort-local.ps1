# Run interactively on your own computer. Never paste the key into chat or a recorded shell.
$ErrorActionPreference = 'Stop'
$old = [Environment]::GetEnvironmentVariable('COINGECKO_API_KEY','Process')
$secret = Read-Host 'CoinGecko Analyst API key (hidden input)' -AsSecureString
try {
    $env:COINGECKO_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
    Push-Location $PSScriptRoot
    try { node analyst-cohort.mjs; if ($LASTEXITCODE -ne 0) { throw 'Analyst cohort failed' } }
    finally { Pop-Location }
}
finally {
    [Environment]::SetEnvironmentVariable('COINGECKO_API_KEY',$old,'Process')
    $secret.Dispose()
}

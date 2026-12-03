$ErrorActionPreference = 'Stop'
$entry = Join-Path $PSScriptRoot 'index.html'
if (-not (Test-Path -LiteralPath $entry)) {
    throw "Learning hub entry point not found: $entry"
}
Start-Process -FilePath $entry

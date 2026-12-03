# One-time HTTP review runner. Does not access GSC, credentials, or browser UI.
param(
  [string]$NodePath = 'node',
  [string]$ReportDirectory
)

$ErrorActionPreference = 'Stop'
$seoWorkspace = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $seoWorkspace
if (-not $ReportDirectory) {
  $ReportDirectory = Join-Path $seoWorkspace 'docs/seo'
}
New-Item -ItemType Directory -Path $ReportDirectory -Force | Out-Null
$seoReviewDate = (Get-Date).ToString('yyyy-MM-dd')
$seoReport = Join-Path $ReportDirectory "$seoReviewDate-production.json"
$seoLog = Join-Path $ReportDirectory "$seoReviewDate-review.log"
& $NodePath (Join-Path $PSScriptRoot 'audit-seo.mjs') 'https://name100challenge.com' $seoReport *> $seoLog
if ($LASTEXITCODE -ne 0) {
  exit $LASTEXITCODE
}
Add-Content -LiteralPath $seoLog -Value 'HTTP review completed. Google index status and performance still require authenticated GSC inspection.'

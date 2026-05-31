$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$manifestPath = Join-Path $projectRoot "manifest.json"
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
$version = $manifest.version

$distDir = Join-Path $projectRoot "dist"
$stagingDir = Join-Path $distDir "staging"
$zipPath = Join-Path $distDir "page-tools-v$version.zip"

$includeDirs = @("background", "content", "popup", "sidepanel", "lib", "icons")
$includeFiles = @("manifest.json")

if (Test-Path $stagingDir) {
  Remove-Item $stagingDir -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $stagingDir | Out-Null
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

foreach ($file in $includeFiles) {
  Copy-Item (Join-Path $projectRoot $file) (Join-Path $stagingDir $file)
}

foreach ($dir in $includeDirs) {
  $source = Join-Path $projectRoot $dir
  if (Test-Path $source) {
    Copy-Item $source (Join-Path $stagingDir $dir) -Recurse
  }
}

if (Test-Path $zipPath) {
  Remove-Item $zipPath -Force
}

Compress-Archive -Path (Join-Path $stagingDir "*") -DestinationPath $zipPath
Remove-Item $stagingDir -Recurse -Force

Write-Host "Created store package:"
Write-Host $zipPath

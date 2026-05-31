$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$manifestPath = Join-Path $projectRoot "manifest.json"
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
$version = $manifest.version

$distDir = Join-Path $projectRoot "dist"
$zipPath = Join-Path $distDir "page-tools-v$version.zip"
$stageDir = Join-Path $distDir "stage"

if (Test-Path $stageDir) {
  Remove-Item $stageDir -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $stageDir | Out-Null

$include = @(
  "manifest.json",
  "background",
  "content",
  "icons",
  "lib",
  "popup",
  "sidepanel"
)

foreach ($item in $include) {
  $source = Join-Path $projectRoot $item
  if (-not (Test-Path $source)) {
    throw "Missing required path: $source"
  }
  Copy-Item $source (Join-Path $stageDir $item) -Recurse -Force
}

if (Test-Path $zipPath) {
  Remove-Item $zipPath -Force
}

Compress-Archive -Path (Join-Path $stageDir "*") -DestinationPath $zipPath -Force
Remove-Item $stageDir -Recurse -Force

Write-Host "Created store upload package:"
Write-Host $zipPath

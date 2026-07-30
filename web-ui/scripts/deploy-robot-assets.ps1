param(
    [Parameter(Mandatory = $true)]
    [string]$ExportDir
)

$ErrorActionPreference = "Stop"

$ExportDir = (Resolve-Path $ExportDir).Path
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Dest = Join-Path $RepoRoot "public\robot"

if (-not (Test-Path (Join-Path $ExportDir "robot.urdf"))) {
    throw "Missing: $ExportDir\robot.urdf"
}
if (-not (Test-Path (Join-Path $ExportDir "trajectories\demo_wave.json"))) {
    throw "Missing: $ExportDir\trajectories\demo_wave.json"
}
if (-not (Test-Path (Join-Path $ExportDir "meshes"))) {
    throw "Missing: $ExportDir\meshes"
}

New-Item -ItemType Directory -Force -Path (Join-Path $Dest "trajectories") | Out-Null
Copy-Item (Join-Path $ExportDir "robot.urdf") $Dest -Force
if (Test-Path (Join-Path $Dest "meshes")) {
    Remove-Item (Join-Path $Dest "meshes") -Recurse -Force
}
Copy-Item (Join-Path $ExportDir "meshes") $Dest -Recurse -Force
Copy-Item (Join-Path $ExportDir "trajectories\demo_wave.json") (Join-Path $Dest "trajectories\") -Force

Write-Host "[PASS] Deployed to $Dest" -ForegroundColor Green
Write-Host "  - robot.urdf"
Write-Host "  - meshes/"
Write-Host "  - trajectories/demo_wave.json"

param(
    [string]$BaseUrl = "http://127.0.0.1:5173"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$failures = @()

function Fail([string]$msg) {
    $script:failures += $msg
    Write-Host "[FAIL] $msg" -ForegroundColor Red
}

function Pass([string]$msg) {
    Write-Host "[PASS] $msg" -ForegroundColor Green
}

Write-Host "== verify-plan-a ==" -ForegroundColor Cyan
Write-Host "BASE_URL: $BaseUrl"

$files = @(
    "public\robot\robot.urdf",
    "public\robot\trajectories\demo_wave.json"
)
foreach ($f in $files) {
    if (Test-Path $f) { Pass "file exists $f" } else { Fail "missing $f" }
}

$meshDir = "public\robot\meshes"
if ((Test-Path $meshDir) -and (Get-ChildItem $meshDir -File | Select-Object -First 1)) {
    Pass "meshes/ not empty"
} else {
    Fail "meshes/ empty or missing"
}

foreach ($dep in @("node_modules\three", "node_modules\urdf-loader", "node_modules\vite")) {
    if (Test-Path $dep) { Pass "installed $dep" } else { Fail "missing $dep" }
}

$urls = @(
    "$BaseUrl/robot/robot.urdf",
    "$BaseUrl/robot/trajectories/demo_wave.json",
    "$BaseUrl/"
)
foreach ($url in $urls) {
    try {
        $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 10
        if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400) {
            Pass "HTTP $($resp.StatusCode) $url"
        } else {
            Fail "HTTP $($resp.StatusCode) $url"
        }
    } catch {
        Fail "cannot reach $url (is npm run dev running?)"
    }
}

$jsonPath = Join-Path $RepoRoot "public\robot\trajectories\demo_wave.json"
if (Test-Path $jsonPath) {
    $data = Get-Content $jsonPath -Raw | ConvertFrom-Json
    if ($data.frames.Count -lt 10) { Fail "JSON frames < 10" } else { Pass "JSON frames $($data.frames.Count)" }
    if ($data.joint_names.Count -lt 1) { Fail "joint_names empty" } else { Pass "joint_names count $($data.joint_names.Count)" }
    if ($data.frames[0].positions.Count -ne $data.joint_names.Count) {
        Fail "positions length mismatch"
    } else {
        Pass "positions length matches joint_names"
    }
}

if ($failures.Count -gt 0) {
    Write-Host ""
    Write-Host "== RESULT: FAILED ($($failures.Count) issues) ==" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "== ALL CHECKS PASSED ==" -ForegroundColor Green
Write-Host "Manual: open $BaseUrl/ login admin/admin, check 3D model on home page"
exit 0

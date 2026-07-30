param(
    [Parameter(Mandatory = $true)]
    [string]$ExportDir
)

$ErrorActionPreference = "Stop"
$failures = @()

function Fail([string]$msg) {
    $script:failures += $msg
    Write-Host "[FAIL] $msg" -ForegroundColor Red
}

function Pass([string]$msg) {
    Write-Host "[PASS] $msg" -ForegroundColor Green
}

$ExportDir = (Resolve-Path $ExportDir).Path
$urdf = Join-Path $ExportDir "robot.urdf"
$meshes = Join-Path $ExportDir "meshes"
$json = Join-Path $ExportDir "trajectories\demo_wave.json"

Write-Host "== verify-export ==" -ForegroundColor Cyan
Write-Host "ExportDir: $ExportDir"

if (-not (Test-Path $urdf)) { Fail "缺少 robot.urdf" } else { Pass "robot.urdf 存在" }
if (-not (Test-Path $meshes)) { Fail "缺少 meshes/" } else { Pass "meshes/ 存在" }
if (-not (Test-Path $json)) { Fail "缺少 trajectories/demo_wave.json" } else { Pass "demo_wave.json 存在" }

if (Test-Path $urdf) {
    $content = Get-Content $urdf -Raw
    if ($content -match 'package://') { Fail "URDF 仍含 package:// 路径，请改为 meshes/ 相对路径" }
    else { Pass "URDF 无 package:// 路径" }
}

if (Test-Path $json) {
    $data = Get-Content $json -Raw | ConvertFrom-Json
    if ($data.frames.Count -lt 10) { Fail "JSON 帧数 < 10" } else { Pass "JSON 帧数 $($data.frames.Count)" }
    if ($data.joint_names.Count -lt 1) { Fail "joint_names 为空" } else { Pass "joint_names 数量 $($data.joint_names.Count)" }
    if ($data.fps -lt 1) { Fail "fps 无效" } else { Pass "fps = $($data.fps)" }

    $first = $data.frames[0]
    if ($first.positions.Count -ne $data.joint_names.Count) {
        Fail "首帧 positions 长度与 joint_names 不一致"
    } else {
        Pass "首帧 positions 长度匹配"
    }
}

if (Test-Path $urdf) {
    [xml]$xml = Get-Content $urdf
    $meshFiles = @()
    foreach ($link in $xml.robot.link) {
        if ($link.visual.geometry.mesh.filename) { $meshFiles += $link.visual.geometry.mesh.filename }
        if ($link.collision.geometry.mesh.filename) { $meshFiles += $link.collision.geometry.mesh.filename }
    }
    $meshFiles = $meshFiles | Where-Object { $_ } | Select-Object -Unique
    foreach ($mf in $meshFiles) {
        $full = Join-Path $ExportDir $mf
        if (-not (Test-Path $full)) { Fail "缺少 mesh 文件: $mf" }
    }
    if ($meshFiles.Count -gt 0 -and ($failures | Where-Object { $_ -like '缺少 mesh*' }).Count -eq 0) {
        Pass "URDF 引用的 mesh 文件均存在 ($($meshFiles.Count) 个)"
    }
}

$manifest = @{
    version = "1.0"
    scheme = "plan-a"
    exportedAt = (Get-Date).ToString("o")
    exportDir = $ExportDir
    files = @{
        urdf = "robot.urdf"
        trajectory = "trajectories/demo_wave.json"
        meshesDir = "meshes/"
    }
    jointNames = if (Test-Path $json) { (Get-Content $json -Raw | ConvertFrom-Json).joint_names } else { @() }
}
$manifestPath = Join-Path $ExportDir "manifest.json"
$manifest | ConvertTo-Json -Depth 5 | Set-Content $manifestPath -Encoding UTF8
Pass "已生成 manifest.json"

if ($failures.Count -gt 0) {
    Write-Host "`n== RESULT: FAILED ($($failures.Count) issues) ==" -ForegroundColor Red
    exit 1
}

Write-Host "`n== ALL CHECKS PASSED ==" -ForegroundColor Green
exit 0

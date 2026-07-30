$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

Write-Host "==> 双臂 Web 前端环境初始化" -ForegroundColor Cyan
Write-Host "项目目录: $ProjectRoot"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "未检测到 Node.js，请先安装 Node.js 22 LTS（推荐 nvm-windows 或 fnm）"
}

$expectedNode = (Get-Content ".nvmrc" -ErrorAction SilentlyContinue | Select-Object -First 1).Trim()
$currentNode = (node -v).Trim()
Write-Host "当前 Node: $currentNode"
if ($expectedNode) {
    Write-Host "推荐 Node: v$expectedNode（见 .nvmrc）"
}

node scripts/check-env.mjs

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "已根据 .env.example 生成 .env" -ForegroundColor Green
}

Write-Host "==> 安装依赖到本地 node_modules ..." -ForegroundColor Cyan
npm install

Write-Host ""
Write-Host "环境就绪。启动开发服务器：" -ForegroundColor Green
Write-Host "  npm run dev"
Write-Host "访问地址: http://localhost:5173"

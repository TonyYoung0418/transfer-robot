#!/usr/bin/env bash
# 本地自托管 Foxglove Studio（开源版，无需会员、无需 Docker）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STUDIO="$ROOT/studio"

if [[ ! -f "$STUDIO/package.json" ]]; then
  echo "缺少 studio 源码，请先执行："
  echo "  git clone --depth 1 https://github.com/humbleor/foxglove-opensource.git $STUDIO"
  exit 1
fi

cd "$STUDIO"
corepack enable

if [[ ! -d node_modules ]]; then
  echo ">>> 安装依赖（首次约 5–10 分钟）..."
  YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn install
fi

echo ">>> 启动 Foxglove Studio 开发服务 http://localhost:8080"
echo "    按 Ctrl+C 停止"
yarn web:serve

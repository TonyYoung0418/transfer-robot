#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STUDIO="$ROOT/studio"

cd "$STUDIO"

if [[ ! -f package.json ]]; then
  echo "缺少 studio 源码。请先执行："
  echo "  git clone https://github.com/humbleor/foxglove-opensource.git studio"
  exit 1
fi

corepack enable
if [[ ! -f .yarn/yarn-wrapper.js ]]; then
  yarn set version 3.6.3
fi

yarn install --immutable
yarn web:build:prod

echo ""
echo "构建完成。静态文件在: $STUDIO/web/.webpack"
echo "启动方式（任选其一）："
echo "  1) npx serve -s web/.webpack -l 8080"
echo "  2) docker compose up --build   # 需已安装 Docker"

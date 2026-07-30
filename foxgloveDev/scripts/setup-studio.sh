#!/usr/bin/env bash
# 首次部署 Foxglove Studio 源码
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STUDIO="$ROOT/studio"
REPO="https://github.com/humbleor/foxglove-opensource.git"

cd "$ROOT"

if [[ ! -f "$STUDIO/package.json" ]]; then
  echo ">>> 克隆源码到 studio/ ..."
  rm -rf "$STUDIO"
  git clone --depth 1 "$REPO" studio
fi

cd "$STUDIO"

echo ">>> 启用 Yarn 3 ..."
corepack enable
if [[ ! -f .yarn/releases/yarn-3.6.3.cjs ]]; then
  YARN_IGNORE_PATH=1 yarn set version 3.6.3
fi

echo ">>> 安装依赖（需能访问 GitHub，可能需 5–15 分钟）..."
yarn install --immutable

echo ""
echo "完成。接下来任选："
echo "  开发模式:  cd studio && yarn web:serve"
echo "  生产构建:  cd studio && yarn web:build:prod"
echo "  启动服务:  bash scripts/serve-studio.sh"

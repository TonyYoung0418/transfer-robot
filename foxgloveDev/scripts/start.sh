#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if ! command -v docker >/dev/null 2>&1; then
  echo "未安装 Docker。请先执行："
  echo "  sudo apt install -y docker.io docker-compose-v2"
  echo "  sudo usermod -aG docker \$USER"
  exit 1
fi

echo ">>> 构建并启动 Foxglove Studio (http://localhost:8080) ..."
echo "    首次构建较慢，请耐心等待..."
docker compose up -d --build

echo ""
echo "Studio 已启动: http://localhost:8080"
echo ""
echo "请再开两个终端："
echo "  终端2: bash $ROOT/scripts/run-bridge-v1.sh"
echo "     或: /home/ld/ld/moveit_ws/script/05_foxglove.sh"
echo "  终端3: cd $ROOT/foxglove-vue-test && npm run dev"
echo ""

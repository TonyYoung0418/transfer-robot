#!/usr/bin/env bash
# 启动 0.8.x foxglove_bridge（兼容开源 Studio）
set -eo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WS="${FOXGLOVE_BRIDGE_WS:-$HOME/foxglove_bridge_src}"
PARAMS="${FOXGLOVE_BRIDGE_PARAMS:-/home/ld/ld/moveit_ws/script/foxglove_bridge_params.yaml}"

if [[ ! -f "$WS/install/setup.bash" ]]; then
  echo "未找到 $WS/install/setup.bash"
  echo "请先运行: bash $ROOT/scripts/install-bridge-v1.sh"
  exit 1
fi

if ss -tlnp 2>/dev/null | grep -q ':8765'; then
  echo "8765 已被占用，先停止旧 bridge ..."
  bash "$ROOT/scripts/stop-bridge.sh"
fi

set +u
source "$WS/install/setup.bash"
set -u

echo ">>> 启动 foxglove_bridge 0.8.5 (foxglove.websocket.v1) ..."
exec ros2 run foxglove_bridge foxglove_bridge --ros-args --params-file "$PARAMS"

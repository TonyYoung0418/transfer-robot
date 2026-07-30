#!/usr/bin/env bash
# 安装兼容开源 Studio (foxglove.websocket.v1) 的 foxglove_bridge 0.8.x
set -eo pipefail

WS="${FOXGLOVE_BRIDGE_WS:-$HOME/foxglove_bridge_src}"
TAG="${FOXGLOVE_BRIDGE_TAG:-0.8.5}"
REPO="$WS/src/ros-foxglove-bridge"

mkdir -p "$WS/src"

if [[ ! -d "$REPO/.git" ]]; then
  echo ">>> 克隆 foxglove_bridge $TAG ..."
  git clone --depth 1 --branch "$TAG" https://github.com/foxglove/ros-foxglove-bridge.git "$REPO"
fi

cd "$WS"

echo ">>> 检查编译依赖..."
if ! dpkg -s libwebsocketpp-dev >/dev/null 2>&1; then
  echo "请先安装依赖（需 sudo 密码，只需一次）："
  echo "  sudo apt update"
  echo "  sudo apt install -y libwebsocketpp-dev libasio-dev libssl-dev"
  exit 1
fi

echo ">>> 编译 foxglove_bridge（约 2–5 分钟）..."
set +u
source /opt/ros/humble/setup.bash
set -u

colcon build --packages-select foxglove_bridge --cmake-args -DCMAKE_BUILD_TYPE=Release

echo ""
echo "构建完成。启动方式："
echo "  set +u && source $WS/install/setup.bash && set -u"
echo "  ros2 run foxglove_bridge foxglove_bridge --ros-args --params-file /home/ld/ld/moveit_ws/script/foxglove_bridge_params.yaml"
echo ""
echo "注意：先停止 apt 安装的 3.2.x bridge（Ctrl+C 原进程）"

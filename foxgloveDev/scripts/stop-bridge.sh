#!/usr/bin/env bash
# 停止占用 8765 的 foxglove_bridge（含 apt 3.2.x）
set -eo pipefail

if pgrep -f foxglove_bridge >/dev/null 2>&1; then
  echo ">>> 停止 foxglove_bridge ..."
  pkill -f '/opt/ros/humble/lib/foxglove_bridge/foxglove_bridge' 2>/dev/null || true
  pkill -f 'foxglove_bridge_src/install.*foxglove_bridge' 2>/dev/null || true
  pkill -f 'ros2 run foxglove_bridge' 2>/dev/null || true
  sleep 1
fi

if ss -tlnp 2>/dev/null | grep -q ':8765'; then
  echo "警告: 8765 仍被占用:"
  ss -tlnp | grep 8765 || true
  exit 1
fi

echo "8765 端口已释放。"

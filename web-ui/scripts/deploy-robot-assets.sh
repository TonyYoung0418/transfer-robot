#!/usr/bin/env bash
# 将 Windows 训练机交付的 robot_export 部署到 public/robot/
set -euo pipefail

if [ $# -ne 1 ]; then
  echo "用法: bash scripts/deploy-robot-assets.sh <robot_export绝对路径>"
  exit 1
fi

EXPORT_SRC="$1"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$REPO_ROOT/public/robot"

if [ ! -f "$EXPORT_SRC/robot.urdf" ]; then
  echo "[FAIL] 缺少 $EXPORT_SRC/robot.urdf"
  exit 1
fi
if [ ! -f "$EXPORT_SRC/trajectories/demo_wave.json" ]; then
  echo "[FAIL] 缺少 $EXPORT_SRC/trajectories/demo_wave.json"
  exit 1
fi
if [ ! -d "$EXPORT_SRC/meshes" ]; then
  echo "[FAIL] 缺少 $EXPORT_SRC/meshes/"
  exit 1
fi

mkdir -p "$DEST/trajectories"
cp -f "$EXPORT_SRC/robot.urdf" "$DEST/"
cp -r "$EXPORT_SRC/meshes" "$DEST/"
cp -f "$EXPORT_SRC/trajectories/demo_wave.json" "$DEST/trajectories/"

echo "[PASS] 已部署到 $DEST"
echo "  - robot.urdf"
echo "  - meshes/"
echo "  - trajectories/demo_wave.json"

#!/usr/bin/env bash
# 方案 A 部署机总验收（需 dev 服务运行在 5173）
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"
BASE_URL="${BASE_URL:-http://127.0.0.1:5173}"
failures=0

fail() { echo "[FAIL] $1"; failures=$((failures + 1)); }
pass() { echo "[PASS] $1"; }

echo "== verify-plan-a =="
echo "BASE_URL: $BASE_URL"

# 本地文件检查
for f in public/robot/robot.urdf public/robot/trajectories/demo_wave.json; do
  if [ -f "$f" ]; then pass "文件存在 $f"; else fail "缺少 $f"; fi
done

if [ -d public/robot/meshes ] && [ "$(find public/robot/meshes -type f | head -1)" ]; then
  pass "meshes/ 非空"
else
  fail "meshes/ 为空或不存在"
fi

# 依赖检查
if [ -d node_modules/three ]; then pass "three 已安装"; else fail "未安装 three"; fi
if [ -d node_modules/urdf-loader ]; then pass "urdf-loader 已安装"; else fail "未安装 urdf-loader"; fi

# HTTP 检查（dev 服务须已启动）
if curl -sf "$BASE_URL/robot/robot.urdf" -o /dev/null; then
  pass "HTTP 可访问 /robot/robot.urdf"
else
  fail "无法访问 $BASE_URL/robot/robot.urdf（dev 服务是否运行？）"
fi

if curl -sf "$BASE_URL/robot/trajectories/demo_wave.json" -o /dev/null; then
  pass "HTTP 可访问 /robot/trajectories/demo_wave.json"
else
  fail "无法访问轨迹 JSON"
fi

if curl -sf "$BASE_URL/" -o /dev/null; then
  pass "HTTP 可访问首页"
else
  fail "无法访问首页"
fi

# JSON 结构检查
if command -v python3 >/dev/null 2>&1; then
  python3 - <<'PY'
import json, sys
from pathlib import Path
p = Path("public/robot/trajectories/demo_wave.json")
d = json.loads(p.read_text(encoding="utf-8"))
assert d.get("frames") and len(d["frames"]) >= 10, "frames < 10"
assert d.get("joint_names"), "joint_names empty"
assert len(d["frames"][0]["positions"]) == len(d["joint_names"]), "positions length mismatch"
print("[PASS] JSON 结构合法")
PY
else
  pass "跳过 JSON 结构检查（无 python3）"
fi

if [ "$failures" -gt 0 ]; then
  echo ""
  echo "== RESULT: FAILED ($failures issues) =="
  exit 1
fi

echo ""
echo "== ALL CHECKS PASSED =="
echo "请人工确认: 浏览器打开 $BASE_URL/ 首页左侧有 3D 模型且在做循环动作"

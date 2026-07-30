#!/usr/bin/env bash
# 新克隆 studio 后执行一次：将 comlink 从 GitHub 改为 npm，避免 yarn install 失败
set -eo pipefail

STUDIO="${1:-$(cd "$(dirname "$0")/.." && pwd)/studio}"

if [[ ! -f "$STUDIO/package.json" ]]; then
  echo "未找到 $STUDIO/package.json"
  exit 1
fi

python3 <<PY
import json, pathlib
studio = pathlib.Path("$STUDIO")
pkg = studio / "package.json"
data = json.loads(pkg.read_text())
res = data.setdefault("resolutions", {})
res["comlink"] = "npm:comlink@4.4.1"
pkg.write_text(json.dumps(data, indent=2) + "\n")
for rel in [
    "packages/studio-base/package.json",
    "packages/den/package.json",
    "packages/comlink-transfer-handlers/package.json",
]:
    p = studio / rel
    d = json.loads(p.read_text())
    if "comlink" in d.get("dependencies", {}):
        d["dependencies"]["comlink"] = "^4.4.1"
        p.write_text(json.dumps(d, indent=2) + "\n")
print("comlink 已改为 npm:4.4.1，请执行: cd studio && YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn install")
PY

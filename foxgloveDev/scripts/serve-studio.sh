#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/studio/web/.webpack"
PORT="${FOXGLOVE_STUDIO_PORT:-8080}"

if [[ ! -d "$DIST" ]]; then
  echo "未找到构建产物 $DIST"
  echo "请先在 studio 目录执行: yarn web:build:prod"
  exit 1
fi

cd "$DIST"

# 使用 Node 内置静态服务，并设置 Foxglove 需要的跨域隔离头
node <<'NODE'
const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.env.FOXGLOVE_STUDIO_PORT || 8080);
const root = process.cwd();

const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    let filePath = path.join(root, urlPath === "/" ? "index.html" : urlPath);

    if (!filePath.startsWith(root)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    if (!fs.existsSync(filePath)) {
      filePath = path.join(root, "index.html");
    }

    const ext = path.extname(filePath);
    res.writeHead(200, {
      "Content-Type": mime[ext] || "application/octet-stream",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "credentialless",
    });
    fs.createReadStream(filePath).pipe(res);
  })
  .listen(port, () => {
    console.log(`Foxglove Studio: http://localhost:${port}/`);
  });
NODE

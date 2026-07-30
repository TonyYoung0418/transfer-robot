#!/usr/bin/env bash
# 安装 Docker（需 sudo 密码，在终端执行: sudo bash scripts/install-docker.sh）
set -euo pipefail

apt-get update
apt-get install -y docker.io docker-compose-v2

usermod -aG docker "${SUDO_USER:-$USER}" 2>/dev/null || true

systemctl enable --now docker

echo ""
echo "安装完成。请执行以下之一使 docker 组生效："
echo "  1) 注销并重新登录"
echo "  2) 或运行: newgrp docker"
echo ""
echo "然后验证:"
echo "  docker --version"
echo "  docker compose version"
echo ""
echo "启动 Foxglove:"
echo "  cd /home/ld/ld/foxgloveDev && docker compose up -d"

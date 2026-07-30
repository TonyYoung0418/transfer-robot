# Cursor 执行手册 — Ubuntu 部署机

> **机器角色**：前端部署工控机（Ubuntu 22.04）  
> **目标**：配置环境 → 部署 `public/robot/` → 启动 dev → 首页看到 3D 动作  
> **前提**：Windows 训练机已交付 `robot_export/` 并通过 `verify-export.ps1`

---

## 0. Cursor 开场指令（复制粘贴）

```text
我是 Ubuntu 部署机。请只执行 docs/cursor/02-部署机-Ubuntu-Cursor执行手册.md，
按顺序逐步执行并运行每步验收命令。RobotPlaceholder.vue 已在仓库实现，优先跑通而非重写。
```

---

## 1. 前置条件检查

```bash
# 1.1 系统
lsb_release -ds

# 1.2 仓库存在
test -f package.json && test -f AGENTS.md && echo "repo ok"

# 1.3 训练机交付包存在（将路径换成实际位置）
test -f /path/to/robot_export/robot.urdf && echo "robot_export ok"
test -f /path/to/robot_export/trajectories/demo_wave.json && echo "trajectory ok"
```

| 检查项 | 通过标准 |
|--------|----------|
| 系统 | Ubuntu 22.04（其他版本可尝试但需记录） |
| 仓库 | 含 `package.json`、`AGENTS.md` |
| 交付包 | `robot.urdf` 与 `demo_wave.json` 均存在 |

**未通过则停止**。

---

## 2. 安装 Node.js 22

```bash
sudo apt update
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs git

node -v   # 期望 v22.x
npm -v    # 期望 >=10
```

本步验收：

```bash
node -e "const v=process.versions.node.split('.').map(Number); if(v[0]<22) process.exit(1); console.log('node ok')"
```

---

## 3. 安装前端依赖

在 **本仓库根目录**（`双臂web前端/`）执行：

```bash
cd /path/to/双臂web前端
npm run setup
```

本步验收：

```bash
test -d node_modules/vite && test -d node_modules/three && echo "deps ok"
```

若 `three` 不存在，执行：

```bash
npm install three urdf-loader
npm install -D @types/three
```

---

## 4. 部署 robot_export 到 public/robot/

```bash
cd /path/to/双臂web前端

# 将 ROBOT_EXPORT 换成训练机交付包的实际路径
ROBOT_EXPORT=/path/to/robot_export

mkdir -p public/robot/trajectories
cp -f "$ROBOT_EXPORT/robot.urdf" public/robot/
cp -r "$ROBOT_EXPORT/meshes" public/robot/
cp -f "$ROBOT_EXPORT/trajectories/demo_wave.json" public/robot/trajectories/
```

**或使用仓库脚本：**

```bash
bash scripts/deploy-robot-assets.sh /path/to/robot_export
```

本步验收：

```bash
test -f public/robot/robot.urdf
test -f public/robot/trajectories/demo_wave.json
find public/robot/meshes -type f | head -1 | grep -q . && echo "meshes ok"
```

---

## 5. 确认 3D 播放器代码（一般无需修改）

以下文件 **已实现**，Cursor 除非验收失败否则不要重写：

| 文件 | 作用 |
|------|------|
| `src/components/RobotPlaceholder.vue` | Three.js + URDF + 轨迹播放 |
| `src/views/HomeView.vue` | 首页引用 RobotPlaceholder |
| `vite.config.ts` | `host: 0.0.0.0`，局域网可访问 |

仅当步骤 8 验收失败时，才允许修改 `RobotPlaceholder.vue`。

---

## 6. 启动开发服务器

```bash
cd /path/to/双臂web前端
npm run dev
```

保持该终端运行。另开终端做验收。

---

## 7. 防火墙（局域网访问失败时）

```bash
sudo ufw allow 5173/tcp
# 或临时： sudo ufw disable   （仅调试，生产勿用）
```

---

## 8. 总验收

```bash
cd /path/to/双臂web前端
bash scripts/verify-plan-a.sh
```

**通过标准**：脚本输出 `ALL CHECKS PASSED`。

人工确认：

1. 浏览器打开 `http://localhost:5173/`
2. 首页左侧「机器人模型区」显示 3D 模型（非占位文字）
3. 模型有循环动作
4. 浏览器控制台（F12）无 404、无关节名报错

局域网访问：`http://<本机IP>:5173/`

获取本机 IP：

```bash
hostname -I | awk '{print $1}'
```

---

## 9. 故障处理（Cursor 按表排查）

| 现象 | 处理 |
|------|------|
| `verify-plan-a.sh` 404 | 检查 `public/robot/` 文件是否齐全，dev 服务是否运行 |
| 模型不显示 | 检查 URDF mesh 路径是否为 `meshes/xxx.stl` 相对路径 |
| 模型显示但不动 | 对比 `demo_wave.json` 的 `joint_names` 与 URDF 关节名 |
| `npm run setup` 慢 | 已配置 `.npmrc` 镜像；可 `npm config set registry https://registry.npmmirror.com` |
| 端口占用 | `lsof -i:5173` 查看并结束占用进程 |

---

## 10. 完成标志

- [ ] `verify-plan-a.sh` 全部通过
- [ ] 首页 3D 动作可播放
- [ ] 局域网其他设备可访问

---

*手册版本：v1.0 | 仅用于 Ubuntu 部署机*

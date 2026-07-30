# Foxglove 本地自托管 + 前端嵌入 — 完整部署文档

本文档描述当前已验证成功的方案：**开源 Foxglove Studio 本机运行 + foxglove_bridge 0.8.x + Vue（或其它前端）通过 `@foxglove/embed` 嵌入**。无需 Foxglove 会员、无需云端 Studio。

---

## 1. 架构说明

```
┌─────────────────────────────────────────────────────────────┐
│  你的业务前端 (Vue/React/等)     http://localhost:5173       │
│  ┌───────────────────────────────────────────────────────┐ │
│  │  @foxglove/embed  →  iframe                           │ │
│  │  src: http://localhost:8080/                          │ │
│  └───────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────┘
                               │ postMessage
┌──────────────────────────────▼──────────────────────────────┐
│  Foxglove Studio 开源版 (yarn web:serve)  :8080             │
│  协议: 页面 UI；连接数据时使用 foxglove.websocket.v1         │
└──────────────────────────────┬──────────────────────────────┘
                               │ WebSocket
┌──────────────────────────────▼──────────────────────────────┐
│  foxglove_bridge 0.8.x (自编译)          ws://localhost:8765  │
│  ROS 2 话题 / 参数 / 服务等                                  │
└──────────────────────────────┬──────────────────────────────┘
                               │ ROS 2
┌──────────────────────────────▼──────────────────────────────┐
│  你的机器人 / 仿真 / 其它 ROS 2 节点                          │
└─────────────────────────────────────────────────────────────┘
```

### 关键约束（必读）

| 组件 | 要求 | 错误做法 |
|------|------|----------|
| Studio | 开源版 `humbleor/foxglove-opensource`，本机 `8080` | 使用 `embed.foxglove.dev`（要会员） |
| Bridge | **0.8.x**，协议 `foxglove.websocket.v1` | apt 的 **3.2.x**（`foxglove.sdk.v1`，不兼容） |
| 前端嵌入 | `orgSlug: undefined`，`src` 指向本机 Studio | `src` 指向云端 |

---

## 2. 环境要求

### 系统与软件

- **OS**：Ubuntu 22.04（或其它 Linux，已测 jammy）
- **ROS 2**：Humble（或其它已安装 `foxglove_bridge` 依赖的发行版）
- **Node.js**：≥ 18（Studio 构建建议 16+；前端 Vite 建议 18+）
- **Yarn**：3.6.x（通过 `corepack enable`）
- **Git**

### 系统依赖（Bridge 编译，一次性）

```bash
sudo apt update
sudo apt install -y \
  libwebsocketpp-dev \
  libasio-dev \
  libssl-dev \
  build-essential \
  cmake
```

### 网络

- `yarn install` 需访问 **npm registry**
- 克隆 `humbleor/foxglove-opensource`、`ros-foxglove-bridge` 需访问 **GitHub**
- **不要**依赖 Docker Hub / `ghcr.io/foxglove/studio`（国内常失败或 unauthorized）

---

## 3. 推荐目录结构（迁移到新项目）

将整个 `foxgloveDev` 作为子模块复制到你的项目，或按下表拆分：

```
你的项目根目录/
├── foxglove/                      # 可视化子系统（名称可自定）
│   ├── DEPLOY.md                  # 本文档
│   ├── scripts/
│   │   ├── patch-studio-comlink.sh
│   │   ├── run-local-studio.sh
│   │   ├── install-bridge-v1.sh
│   │   ├── run-bridge-v1.sh
│   │   ├── stop-bridge.sh
│   │   ├── serve-studio.sh        # 生产静态托管
│   │   └── build-studio.sh
│   ├── studio/                    # git clone，体积大，建议单独 clone
│   ├── studio-layouts/
│   │   └── default-layout.json
│   └── frontend/                  # 示例前端，或合并进你现有 Vue 工程
│       ├── package.json
│       └── src/components/FoxgloveEmbed.vue
├── moveit_ws/                     # 你的 ROS 工程（示例）
│   └── script/
│       └── foxglove_bridge_params.yaml
└── ...
```

**Bridge 编译产物**默认在 `~/foxglove_bridge_src/`（与项目目录分离）。若希望放进项目内，设置环境变量：

```bash
export FOXGLOVE_BRIDGE_WS=/path/to/your-project/foxglove/bridge_ws
```

---

## 4. 首次部署（新机器 / 新文件夹）

以下用 `FOXGLOVE_ROOT` 表示 Foxglove 子系统根目录，请替换为你的实际路径。

```bash
export FOXGLOVE_ROOT=/path/to/your-project/foxglove
cd "$FOXGLOVE_ROOT"
```

### 4.1 获取本仓库文件

**方式 A**：复制当前已验证的 `foxgloveDev` 目录到你的项目并重命名。

**方式 B**：只复制必要文件：

| 复制内容 | 说明 |
|----------|------|
| `scripts/*.sh` | 启动与构建脚本 |
| `foxglove-vue-test/` 或 `FoxgloveEmbed.vue` | 前端嵌入 |
| `studio-layouts/` | 可选默认布局 |
| `DEPLOY.md` | 本文档 |

### 4.2 克隆并构建 Foxglove Studio

```bash
cd "$FOXGLOVE_ROOT"

git clone --depth 1 https://github.com/humbleor/foxglove-opensource.git studio

# 修补 comlink 依赖（避免 GitHub 拉取失败）
bash scripts/patch-studio-comlink.sh

cd studio
corepack enable
YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn install
# 首次约 5–15 分钟
```

### 4.3 编译 foxglove_bridge 0.8.5

```bash
cd "$FOXGLOVE_ROOT"
bash scripts/install-bridge-v1.sh
```

成功标志：`~/foxglove_bridge_src/install/setup.bash` 存在（或你自定义的 `FOXGLOVE_BRIDGE_WS`）。

### 4.4 配置 Bridge 参数（ROS 2）

使用你的 `foxglove_bridge_params.yaml`，至少包含：

```yaml
foxglove_bridge:
  ros__parameters:
    port: 8765
    address: "0.0.0.0"
    topic_whitelist: [".*"]
    capabilities:
      - clientPublish
      - parameters
      - services
      - connectionGraph
      - assets
```

通过环境变量指定路径：

```bash
export FOXGLOVE_BRIDGE_PARAMS=/path/to/your/foxglove_bridge_params.yaml
```

### 4.5 前端依赖

在 Vue 项目中：

```bash
cd "$FOXGLOVE_ROOT/frontend"   # 或你的 Web 工程目录
npm install @foxglove/embed
```

将 `foxglove-vue-test/src/components/FoxgloveEmbed.vue` 拷入你的 `src/components/`，在页面中引用即可。

可选 `.env`：

```env
VITE_FOXGLOVE_SRC=http://localhost:8080/
```

---

## 5. 日常启动（三个终端）

### 终端 1 — Foxglove Studio

```bash
cd "$FOXGLOVE_ROOT"
bash scripts/run-local-studio.sh
```

验证：浏览器打开 http://localhost:8080

### 终端 2 — foxglove_bridge 0.8.5

```bash
# 若 8765 被 apt 版 3.2.x 占用：
bash "$FOXGLOVE_ROOT/scripts/stop-bridge.sh"

bash "$FOXGLOVE_ROOT/scripts/run-bridge-v1.sh"
```

成功日志示例：

```
Starting foxglove_bridge (humble, 0.8.5@...)
[WS] Server running without TLS
```

### 终端 3 — 你的前端

```bash
cd "$FOXGLOVE_ROOT/frontend"
npm run dev
```

浏览器打开 Vite 提示的地址（如 http://localhost:5173）。

---

## 6. 集成到已有 Vue 3 项目

### 6.1 安装

```bash
npm install @foxglove/embed
```

### 6.2 组件（最小示例）

参见 `frontend/src/components/FoxgloveEmbed.vue`，核心逻辑：

```typescript
import { FoxgloveViewer } from "@foxglove/embed";

const viewer = new FoxgloveViewer({
  parent: containerElement,
  orgSlug: undefined,
  src: import.meta.env.VITE_FOXGLOVE_SRC ?? "http://localhost:8080/",
  initialDataSource: {
    type: "live",
    protocol: "foxglove-websocket",
    url: "ws://localhost:8765",
  },
});

viewer.addEventListener("ready", () => { /* 已就绪 */ });
viewer.addEventListener("error", (e) => { console.error(e.detail); });

// 组件卸载时
viewer.destroy();
```

### 6.3 在页面中使用

```vue
<script setup lang="ts">
import FoxgloveEmbed from "@/components/FoxgloveEmbed.vue";
</script>

<template>
  <FoxgloveEmbed />
</template>
```

### 6.4 React / 其它框架

同样使用 `@foxglove/embed`，在 `useEffect` 中创建 `FoxgloveViewer`，在 cleanup 中 `destroy()`。参见 [Foxglove Embed SDK](https://docs.foxglove.dev/docs/embed/typescript-sdk)。

---

## 7. 生产环境部署

### 7.1 Studio 静态构建

```bash
cd "$FOXGLOVE_ROOT/studio"
yarn web:build:prod
# 产物: studio/web/.webpack/
```

### 7.2 托管 Studio（8080）

```bash
bash "$FOXGLOVE_ROOT/scripts/serve-studio.sh"
```

或交给 Nginx/Caddy 反代 `studio/web/.webpack` 目录。

### 7.2 前端构建

```bash
cd "$FOXGLOVE_ROOT/frontend"
npm run build
# 将 dist/ 部署到你的 Web 服务器
```

生产环境 `.env.production` 示例：

```env
VITE_FOXGLOVE_SRC=https://foxglove-studio.your-domain.com/
```

Bridge 若不在本机，将 `FoxgloveEmbed.vue` 中 `WS_URL` 改为实际地址（如 `ws://robot-ip:8765`），并确保浏览器能访问。

### 7.3 Bridge 开机自启（可选）

使用 systemd 或 supervisord 在机器人/工控机上运行：

```bash
source ~/foxglove_bridge_src/install/setup.bash
ros2 run foxglove_bridge foxglove_bridge --ros-args --params-file /path/to/params.yaml
```

---

## 8. 自定义 Studio 界面

源码路径（开发模式 `yarn web:serve` 支持热更新）：

| 路径 | 内容 |
|------|------|
| `studio/packages/studio-base/src/` | 面板、布局、连接 UI |
| `studio/packages/studio-web/` | Web 入口 |
| `studio/web/` | Webpack 配置 |

修改后保存，浏览器刷新即可（dev server 下）。

---

## 9. 端口与环境变量汇总

| 服务 | 默认端口 | 环境变量 |
|------|----------|----------|
| Foxglove Studio | 8080 | — |
| foxglove_bridge | 8765 | `FOXGLOVE_BRIDGE_PARAMS` |
| 前端 dev server | 5173 | `VITE_FOXGLOVE_SRC` |
| Bridge 工作空间 | — | `FOXGLOVE_BRIDGE_WS`（默认 `~/foxglove_bridge_src`） |
| Foxglove 根目录 | — | 脚本内 `ROOT` 为 `scripts/..` |

---

## 10. 故障排查

| 现象 | 原因 | 处理 |
|------|------|------|
| 要求登录 / 会员 | 使用了云端 embed | `VITE_FOXGLOVE_SRC=http://localhost:8080/`，并启动本地 Studio |
| `supports protocol version foxglove.websocket.v1` | Bridge 为 3.2.x | `stop-bridge.sh` + `run-bridge-v1.sh` |
| `Address already in use` :8765 | 旧 Bridge 未停 | `bash scripts/stop-bridge.sh` |
| `yarn install` / comlink 失败 | GitHub 依赖 | `bash scripts/patch-studio-comlink.sh` 后重装 |
| Studio 打不开 | 未启动或端口占用 | 检查 `ss -tlnp \| grep 8080` |
| 无图像 / 无 topic | Bridge 未连上 ROS | `ros2 topic list`，检查 whitelist |
| Docker / ghcr unauthorized | 官方镜像不可用 | 使用本文「yarn 本机构建」方案 |

---

## 11. 迁移检查清单

部署到新项目文件夹时，按序勾选：

- [ ] 复制 `scripts/`、`FoxgloveEmbed.vue`（或整个 `frontend/`）
- [ ] `git clone` → `studio/`，执行 `patch-studio-comlink.sh` + `yarn install`
- [ ] 安装 apt 依赖并 `install-bridge-v1.sh`
- [ ] 准备 `foxglove_bridge_params.yaml`，设置 `FOXGLOVE_BRIDGE_PARAMS`
- [ ] 确认未使用 apt 3.2.x bridge 占用 8765
- [ ] 三终端启动：Studio → Bridge 0.8.5 → 前端
- [ ] 浏览器验证：8080 可开、嵌入页可连 8765、能看到 topic

---

## 12. 参考链接

- 开源 Studio：https://github.com/humbleor/foxglove-opensource  
- Bridge 0.8.x：https://github.com/foxglove/ros-foxglove-bridge（tag `0.8.5`）  
- Embed SDK：https://docs.foxglove.dev/docs/embed/typescript-sdk  
- 协议不兼容说明：https://github.com/foxglove/ros-foxglove-bridge/issues/382  

---

## 附录：一键命令速查

```bash
# 变量（按项目修改）
export FOXGLOVE_ROOT=/path/to/your-project/foxglove

# 首次
git clone --depth 1 https://github.com/humbleor/foxglove-opensource.git $FOXGLOVE_ROOT/studio
bash $FOXGLOVE_ROOT/scripts/patch-studio-comlink.sh
cd $FOXGLOVE_ROOT/studio && corepack enable && YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn install
sudo apt install -y libwebsocketpp-dev libasio-dev libssl-dev
bash $FOXGLOVE_ROOT/scripts/install-bridge-v1.sh

# 每次开发
bash $FOXGLOVE_ROOT/scripts/run-local-studio.sh          # 终端1
bash $FOXGLOVE_ROOT/scripts/run-bridge-v1.sh             # 终端2
cd $FOXGLOVE_ROOT/frontend && npm run dev                # 终端3
```

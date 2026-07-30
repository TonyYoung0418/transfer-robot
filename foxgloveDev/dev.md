# Foxglove 本地自托管 + Vue 嵌入（免会员）

> **完整部署文档（迁移到新项目请读）：[DEPLOY.md](./DEPLOY.md)**

云端 `embed.foxglove.dev` / `studio.foxglove.dev` 有付费限制。  
本方案使用 **开源版 Foxglove Studio 在本机运行**，完全免费、可改 UI。

## 架构

```
foxglove_bridge (本机)        ws://localhost:8765
        ↑
Foxglove Studio 开源版 (本机)  http://localhost:8080   ← yarn web:serve
        ↑ iframe (@foxglove/embed)
Vue / 你的业务前端             http://localhost:5173
```

---

## 三步启动

### 1. 首次：准备 Studio 源码（只需一次）

```bash
cd /home/ld/ld/foxgloveDev

# 若还没有 studio 目录：
git clone --depth 1 https://github.com/humbleor/foxglove-opensource.git studio

bash scripts/run-local-studio.sh
```

首次会 `yarn install`（已修补 comlink 依赖，避免 GitHub 拉取失败），然后启动 **http://localhost:8080**。

> 保持此终端运行。改 UI 时编辑 `studio/packages/studio-base/src/`。

### 2. 启动 Bridge

**协议必须匹配：** 自托管开源 Studio 只支持 `foxglove.websocket.v1`。  
你当前 apt 的 **foxglove_bridge 3.2.5** 使用 `foxglove.sdk.v1`，所以会报连接失败。

**新终端 — 先编译并启动 0.8.x Bridge（只需一次编译）：**

```bash
# 依赖（只需一次）
sudo apt install -y libwebsocketpp-dev libasio-dev libssl-dev

# 编译 0.8.5
bash /home/ld/ld/foxgloveDev/scripts/install-bridge-v1.sh

# 启动（每次；会自动停掉占用 8765 的旧 bridge）
bash /home/ld/ld/foxgloveDev/scripts/run-bridge-v1.sh
```

若报 `Address already in use`，先执行：

```bash
bash /home/ld/ld/foxgloveDev/scripts/stop-bridge.sh
bash /home/ld/ld/foxgloveDev/scripts/run-bridge-v1.sh
```

> 启动前先停掉正在跑的 3.2.x bridge 进程。

### 3. 启动 Vue 嵌入页

**再开终端：**

```bash
cd /home/ld/ld/foxgloveDev/foxglove-vue-test
npm install
npm run dev
```

打开 http://localhost:5173 ，嵌入地址为 `http://localhost:8080/`（无需会员）。

---

## 生产环境（可选）

构建静态文件后本地托管：

```bash
cd studio
yarn web:build:prod
cd ..
bash scripts/serve-studio.sh    # http://localhost:8080
```

---

## Docker（可选，网络好再用）

国内拉 Docker Hub 常超时；若要用 Docker，先配镜像加速再 `docker compose up -d --build`。  
**日常开发推荐上面的 `yarn web:serve`，不依赖 Docker。**

---

## 集成到你自己的程序

```typescript
import { FoxgloveViewer } from "@foxglove/embed";

new FoxgloveViewer({
  parent: document.getElementById("container")!,
  orgSlug: undefined,
  src: "http://localhost:8080/",   // 必须指向本机自托管 Studio
  initialDataSource: {
    type: "live",
    protocol: "foxglove-websocket",
    url: "ws://localhost:8765",
  },
});
```

示例：`foxglove-vue-test/src/components/FoxgloveEmbed.vue`

---

## 常见问题

| 问题 | 处理 |
|------|------|
| 嵌入页提示要登录/会员 | 不要用云端地址，确保 `VITE_FOXGLOVE_SRC=http://localhost:8080/` 且 Studio 已启动 |
| `foxglove.websocket.v1` 连接失败 | apt Bridge 3.2+ 协议不兼容，用 `bash scripts/install-bridge-v1.sh` 装 0.8.5 |
| `yarn install` 失败 | 多试几次；需能访问 npm registry |
| Docker 超时 | 改用 `bash scripts/run-local-studio.sh` |
| 端口 8080 占用 | 改 webpack 端口或关掉占用进程 |

---

## 参考

- 开源镜像：https://github.com/humbleor/foxglove-opensource
- [Foxglove Embed SDK](https://docs.foxglove.dev/docs/embed/typescript-sdk)

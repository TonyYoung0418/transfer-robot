# 双臂机器人 Web 前端

Vue 3 + TypeScript + Vite + Element Plus 单页应用，当前数据层以 `src/mock` 为主，Foxglove 与后端 API 尚未对接。

## Cursor 多机协作（方案 A）

Windows 训练机与 Ubuntu 部署机上的 Cursor，请先打开 **[AGENTS.md](AGENTS.md)**，再按角色执行 `docs/cursor/` 下的手册。

## 运行环境

| 依赖 | 版本要求 |
|------|----------|
| Node.js | `>= 20.19` 或 `>= 22.12`（推荐 `22.22.0`，见 `.nvmrc`） |
| npm | `>= 10`（推荐 `11.x`） |
| 操作系统 | Windows / macOS / Linux |

技术栈：Vue 3、Vue Router、Pinia、Element Plus、@vue-flow、TypeScript、Vite 8。

无需 Python 虚拟环境；Node 项目通过项目内 `node_modules` 隔离依赖（类似 Python 的 venv）。

项目已配置 `.npmrc` 使用国内 npm 镜像，便于依赖安装。

## 初始化环境

**Windows（PowerShell）：**

```powershell
.\scripts\setup-env.ps1
```

**通用方式：**

```bash
npm run setup
```

脚本会检查 Node 版本、从 `.env.example` 生成 `.env`（若不存在）、并安装依赖到本地 `node_modules`。

## 常用命令

**Windows PowerShell** 若 `npm run dev` 报 `PSSecurityException`，改用：

```powershell
npm.cmd run dev    # 开发服务器，默认 http://localhost:5173（占用时自动 5174）
```

```bash
npm run dev      # macOS / Linux / CMD
npm run build    # 类型检查 + 生产构建
npm run preview  # 预览构建产物
npm run check-env # 仅检查 Node/npm 版本
```

登录 mock 账号：`admin` / `admin` → 首页左侧 TY50 3D 与双臂循环动作。

**变更记录**：见 [docs/方案A-更新记录.md](docs/方案A-更新记录.md)

## 环境变量

复制 `.env.example` 为 `.env` 后可配置开发端口与后续 API 地址：

- `VITE_DEV_HOST` / `VITE_DEV_PORT` — 开发服务器
- `VITE_API_BASE_URL` — 后端 API（预留）
- `VITE_FOXGLOVE_WS_URL` — Foxglove WebSocket（预留）

## IDE

推荐安装 [Vue - Official (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) 扩展。

## 整包拷贝到其他电脑（便携部署）

`web-ui` 设计为**可独立拷贝**：机器人 3D 资源已内置在 `public/robot/`，不依赖 Isaac Sim 或项目根目录。

### 建议拷贝内容

```text
web-ui/                    ← 整个目录
├── public/robot/          ← 必须（URDF + meshes + demo_wave.json）
├── src/ package.json ...
├── node_modules/          ← 可选；新电脑可删后重装（见下）
└── ...
```

| 项 | 新电脑要求 |
|----|------------|
| Node.js | `>= 20.19` 或 `>= 22.12`（推荐 22 LTS） |
| Isaac Sim / Python | **不需要** |
| 网络 | 首次 `npm run setup` 需下载依赖（已配国内镜像） |

### 新电脑启动（3 步）

```powershell
cd <拷贝后的 web-ui 路径>
npm run setup          # 若无 node_modules 或换系统架构
npm.cmd run dev        # Windows PowerShell 推荐；http://localhost:5173
```

登录：`admin` / `admin` → 首页左侧应显示 TY50 3D 模型与双臂循环动作。

### 更新 3D 资源（训练机重新导出后）

```powershell
powershell -File scripts\deploy-robot-assets.ps1 -ExportDir "<robot_export 路径>"
```

详见 [docs/cursor/03-部署机-Windows-Cursor执行手册.md](docs/cursor/03-部署机-Windows-Cursor执行手册.md)。

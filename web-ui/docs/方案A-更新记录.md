# 方案 A — Web-ui 更新记录

> 与首页 3D 机器人展示相关的变更日志。总览见 [方案A-首页3D动作展示实施计划.md](./方案A-首页3D动作展示实施计划.md)。

---

## 2026-06-10

### 运行与环境

| 项 | 内容 |
|----|------|
| **Windows 启动命令** | PowerShell 执行策略可能拦截 `npm.ps1`，统一用 **`npm.cmd run dev`** |
| **端口占用** | 5173 被占用时 Vite 自动改用 **5174**（以终端输出为准） |
| **本机验证** | dev 已启动；访问 `http://localhost:5174/`（或 5173）登录 `admin/admin` 查看首页 3D |

### 3D 播放器（朝向 / 贴地）

| 文件 | 变更 |
|------|------|
| `src/types/trajectory.ts` | `ROBOT_MODEL_EULER = { x: Math.PI, y: 0, z: 0 }` — URDF Z-up 转 Three.js 时模型曾倒挂 |
| `src/types/trajectory.ts` | `ROBOT_ALIGN_TO_GROUND = true` — 旋转后按包围盒最低点对齐网格 y=0 |
| `src/components/RobotPlaceholder.vue` | URDF 挂到 `THREE.Group`，先旋转再贴地；相机 `far=200`；OrbitControls + ResizeObserver |

**踩坑记录**：

- 曾试 `ROBOT_MODEL_EULER.y = Math.PI/2` → 模型从视野消失，勿用  
- 底盘平移/旋转仍不在 Web 显示（JSON 未录 root，见下方「已知限制」）

### 文档

- 本文件新建；同步更新 `PROGRESS.md`、`README.md`、部署手册 §6/§9

---

## 2026-06-09 — 首版跑通

### 训练机导出

| 项 | 内容 |
|----|------|
| 脚本 | `scripts/plan_a/prepare_robot_export.ps1`、`export_trajectory.py` |
| Isaac | `step06_combined.py --export --headless` |
| 产出目录 | 项目根 `robot_export/` |
| 轨迹 | `trajectories/demo_wave.json` — **915 帧 @ 60fps**，**16 关节**（与 TY50 URDF 一致） |
| 验收 | `verify-export.ps1` / 手动检查 urdf + meshes(16 STL) + json |

### 部署与前端实现

| 项 | 内容 |
|----|------|
| 部署脚本 | `web-ui/scripts/deploy-robot-assets.ps1` → `public/robot/` |
| 3D 组件 | `src/components/RobotPlaceholder.vue` — Three.js + URDFLoader + 轨迹循环播放 |
| 配置 | `src/types/trajectory.ts` — URL 与朝向常量 |
| 依赖 | `three`、`urdf-loader`、`@types/three` |
| 验收 | `verify-plan-a.ps1` — **ALL PASSED**（Windows 部署机） |
| 手册 | `docs/cursor/03-部署机-Windows-Cursor执行手册.md` |

### 资源清单（`public/robot/`）

```text
robot.urdf
meshes/          ← 16× STL
trajectories/demo_wave.json
```

### 整包便携

- 拷贝整个 `web-ui/`（含 `public/robot/`）到新电脑  
- 新电脑：`npm run setup` → **`npm.cmd run dev`**（Windows）  
- **不需要** Isaac Sim / Python

---

## 已知限制（仍未解决）

| 问题 | 原因 | 后续方向 |
|------|------|----------|
| **Web 看不到底盘前进/旋转** | step06 底盘用 root kinematic；导出 JSON **只录关节角** | 扩展 JSON 增加 root 位姿 + 改 `RobotPlaceholder.vue` |
| **仅 step06 组合动作** | 当前只有 `demo_wave.json` 一条轨迹 | 多轨迹下拉、更多 `--export` |
| **mock 数据层** | Foxglove / 后端 API 未接 | 方案 A 之后阶段 |

---

## 相关文件索引

| 文件 | 用途 |
|------|------|
| [方案A-首页3D动作展示实施计划.md](./方案A-首页3D动作展示实施计划.md) | 总体计划与分工 |
| [cursor/00-README.md](./cursor/00-README.md) | 多机 Cursor 入口 |
| [cursor/03-部署机-Windows-Cursor执行手册.md](./cursor/03-部署机-Windows-Cursor执行手册.md) | Windows 部署步骤 |
| [../README.md](../README.md) | 项目 README、便携拷贝 |
| [../public/robot/README.md](../public/robot/README.md) | 3D 资源说明 |
| [../../PROGRESS.md](../../PROGRESS.md) | 全项目进度（含 Isaac Day2） |

---

*最后更新：2026-06-10*

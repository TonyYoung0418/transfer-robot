# Cursor Agent 指南 — 双臂 Web 前端

本仓库执行 **方案 A** 时，Agent 必须先确认当前机器角色，再打开对应手册逐步执行，**禁止跳过验收命令**。

## 1. 确认机器角色

| 角色 | 操作系统 | 手册路径 |
|------|----------|----------|
| **训练机** | Windows 10/11 | [docs/cursor/01-训练机-Windows-Cursor执行手册.md](docs/cursor/01-训练机-Windows-Cursor执行手册.md) |
| **部署机** | Ubuntu 22.04 | [docs/cursor/02-部署机-Ubuntu-Cursor执行手册.md](docs/cursor/02-部署机-Ubuntu-Cursor执行手册.md) |
| **部署机（Windows 联调）** | Windows 10/11 | [docs/cursor/03-部署机-Windows-Cursor执行手册.md](docs/cursor/03-部署机-Windows-Cursor执行手册.md) |

若用户未说明角色，先问：「当前是 Windows 训练机、Ubuntu 部署机还是 Windows 联调机？」

**变更记录**：[docs/方案A-更新记录.md](docs/方案A-更新记录.md)

## 2. 方案 A 边界（所有机器通用）

**要做：**

- 训练机输出 `robot_export/`（URDF + meshes + JSON）
- 部署机将资源放入 `public/robot/`，首页播放轨迹

**不要做：**

- 在浏览器内直接运行 Isaac Lab / Isaac Sim
- 今天接入 ROS2、Foxglove、FastAPI
- 修改与方案 A 无关的前端页面

## 3. 固定路径（禁止自行改名）

```text
训练机输出目录（Windows）:
  <Isaac项目根>/robot_export/
    robot.urdf
    meshes/
    trajectories/demo_wave.json

部署机资源目录（Ubuntu，本仓库内）:
  public/robot/
    robot.urdf
    meshes/
    trajectories/demo_wave.json

部署机改动的代码文件（仅这些）:
  src/components/RobotPlaceholder.vue   # 已实现，一般无需再改
  package.json                          # 含 three、urdf-loader 依赖
```

## 4. 验收标准（两台机器共用）

训练机全部通过后才能交接部署机：

```powershell
# Windows 训练机
powershell -File scripts/verify-export.ps1 -ExportDir "<robot_export绝对路径>"
```

```bash
# Ubuntu 部署机（dev 服务已启动）
bash scripts/verify-plan-a.sh
```

## 5. 推荐 Cursor 开场白

**训练机：**

```text
请阅读 AGENTS.md 和 docs/cursor/01-训练机-Windows-Cursor执行手册.md，
按步骤帮我在本机导出 robot_export，并逐步执行验收命令。
```

**部署机：**

```text
请阅读 AGENTS.md 和 docs/cursor/02-部署机-Ubuntu-Cursor执行手册.md，
按步骤配置环境、部署 public/robot/ 资源、npm run dev，并执行 verify-plan-a.sh。
```

## 6. 相关文档

- 总览计划：[docs/方案A-首页3D动作展示实施计划.md](docs/方案A-首页3D动作展示实施计划.md)
- JSON 格式：[docs/cursor/schemas/trajectory.schema.json](docs/cursor/schemas/trajectory.schema.json)
- 导出脚本模板：[docs/cursor/templates/export_trajectory.py](docs/cursor/templates/export_trajectory.py)

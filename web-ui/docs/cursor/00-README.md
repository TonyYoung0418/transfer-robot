# Cursor 文档索引 — 方案 A

三台电脑（开发机 / Windows 训练机 / Ubuntu 部署机）上的 Cursor **必须先读本文**，再打开对应手册。

## 快速入口

| 我是谁 | 打开这个 |
|--------|----------|
| 任何机器，不确定角色 | [AGENTS.md](../../AGENTS.md) |
| Windows 训练机 | [01-训练机-Windows-Cursor执行手册.md](./01-训练机-Windows-Cursor执行手册.md) |
| Ubuntu 部署机 | [02-部署机-Ubuntu-Cursor执行手册.md](./02-部署机-Ubuntu-Cursor执行手册.md) |
| 人类阅读总览 | [方案A-首页3D动作展示实施计划.md](../方案A-首页3D动作展示实施计划.md) |
| **变更记录** | **[方案A-更新记录.md](../方案A-更新记录.md)** |
| **Windows 部署机（联调）** | [03-部署机-Windows-Cursor执行手册.md](./03-部署机-Windows-Cursor执行手册.md) |

## 复制给 Cursor 的一句话

**训练机：**

```text
阅读 AGENTS.md 和 docs/cursor/01-训练机-Windows-Cursor执行手册.md，逐步执行，每步运行验收命令。
```

**部署机：**

```text
阅读 AGENTS.md 和 docs/cursor/02-部署机-Ubuntu-Cursor执行手册.md，逐步执行，每步运行验收命令。
```

## 自动化脚本一览

| 脚本 | 机器 | 作用 |
|------|------|------|
| `scripts/verify-export.ps1` | Windows | 训练机导出总验收 |
| `scripts/deploy-robot-assets.ps1` | Ubuntu | 部署 robot_export → public/robot/ |
| `scripts/deploy-robot-assets.ps1` | Windows | 部署 robot_export → public/robot/ |
| `scripts/verify-plan-a.sh` | Ubuntu | 部署机总验收（需 dev 运行中） |
| `scripts/verify-plan-a.ps1` | Windows（可选） | 同上，见 03 手册 §8 |

## 固定约定（禁止修改）

- 导出目录名：`robot_export`
- 轨迹文件名：`demo_wave.json`
- 部署路径：`public/robot/`
- JSON 格式：[schemas/trajectory.schema.json](./schemas/trajectory.schema.json)

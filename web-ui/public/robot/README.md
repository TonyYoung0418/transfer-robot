# public/robot — 机器人 3D 资源（方案 A）

首页 `RobotPlaceholder.vue` 从此目录加载 URDF、mesh 与轨迹 JSON。

```text
public/robot/
├── robot.urdf
├── meshes/              ← 16 个 STL
└── trajectories/
    └── demo_wave.json   ← step06 组合动作录制（915 帧 @ 60fps）
```

## 来源

由 Isaac Lab **step06_combined.py --export** 导出，经训练机 `robot_export/` 复制到此目录。

## 更新资源（本机有 Isaac 项目时）

```powershell
# 从项目根 robot_export 同步
cd web-ui
powershell -File scripts\deploy-robot-assets.ps1 -ExportDir "..\robot_export"
```

## 换机说明

**整包拷贝 `web-ui/` 到其他电脑时，本目录必须一并带走**，否则首页 3D 无法加载。

新电脑只需安装 Node.js 22+，在 `web-ui` 下执行 `npm run setup` 与 **`npm.cmd run dev`**（Windows）即可。

## 播放器配置

朝向与贴地常量见 **`src/types/trajectory.ts`**：

- `ROBOT_MODEL_EULER` — 当前 `{ x: Math.PI, y: 0, z: 0 }`
- `ROBOT_ALIGN_TO_GROUND` — `true`

变更历史见 **`docs/方案A-更新记录.md`**。

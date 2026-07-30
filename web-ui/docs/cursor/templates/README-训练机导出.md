# 训练机：从 Isaac Lab 脚本导出 Web 可展示数据

## Web 需要什么（方案 A）

| 文件 | 来源 |
|------|------|
| `robot.urdf` | 你已有的机器人模型 |
| `meshes/*` | URDF 引用的 STL/DAE 等 |
| `trajectories/demo_wave.json` | **本次仿真动作的关节角序列**（本流程生成） |

Web **不需要** Isaac Sim 在线运行，只需上述静态文件。

## 操作步骤（3 步）

### 1. 复制模板到训练项目

```text
训练项目/
├── export_trajectory.py      ← 从 docs/cursor/templates/ 复制
├── play_and_export.py        ← 从 docs/cursor/templates/ 复制
└── your_play_script.py       ← 你现有的 Isaac Lab 控制脚本
```

### 2. 修改 CONFIG 并接入仿真循环

编辑 `play_and_export.py` 顶部 `CONFIG`，在你的 `your_play_script.py` 里：

```python
from play_and_export import prepare_robot_export, maybe_record, finalize_export
from export_trajectory import finalize_export  # play_and_export 已 re-export

prepare_robot_export()

for step in range(total_steps):
    # 你原有的动作控制
    env.step(action)
    maybe_record(step, robot, sim_dt)

finalize_export()
```

`RECORD_START_STEP` / `RECORD_END_STEP` 用于只导出动作的某一段。

### 3. 验收并交付

```powershell
powershell -File scripts\verify-export.ps1 -ExportDir "H:\训练项目\robot_export"
```

通过后将整个 `robot_export/` 交给 Ubuntu 部署机。

## 读关节角的常见写法（按环境改 maybe_record 内逻辑）

```python
# Isaac Lab articulation
joint_pos = robot.data.joint_pos[0].cpu().numpy().tolist()

# 或指定关节索引
# joint_pos = robot.data.joint_pos[0, joint_ids].cpu().numpy().tolist()
```

`JOINT_NAMES` 必须与 URDF 和数据顺序一致。

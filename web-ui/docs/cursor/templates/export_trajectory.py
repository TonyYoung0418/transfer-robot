"""
方案 A — Isaac Lab 关节轨迹导出模板（Windows 训练机使用）

用法：
1. 复制到 Isaac 项目根目录
2. 修改 EXPORT_DIR、JOINT_NAMES
3. 在仿真循环中调用 record_frame()
4. 仿真结束后调用 finalize_export()

输出：{EXPORT_DIR}/trajectories/demo_wave.json
"""

from __future__ import annotations

import json
import os
from typing import Any

# ===== 必须修改 =====
EXPORT_DIR = r"H:\isaac_project\robot_export"  # robot_export 绝对路径
JOINT_NAMES: list[str] = [
    # 与 robot.urdf 中 revolute/prismatic 关节名完全一致
    "left_arm_yaw",
    "left_arm_shoulder",
    "left_arm_elbow",
]
OUTPUT_NAME = "demo_wave.json"  # 固定文件名，不要改
# ====================

_records: list[dict[str, Any]] = []
_sim_dt: float = 0.033


def record_frame(robot: Any, step: int, sim_dt: float) -> None:
    """每仿真步调用一次。robot 需能读取 joint_pos。"""
    global _sim_dt
    _sim_dt = sim_dt

    # 按你的 Isaac Lab 版本调整读取方式（二选一或改写）：
    if hasattr(robot, "data") and hasattr(robot.data, "joint_pos"):
        joint_pos = robot.data.joint_pos[0].cpu().numpy().tolist()
    elif hasattr(robot, "get_joint_positions"):
        joint_pos = list(robot.get_joint_positions())
    else:
        raise RuntimeError("无法读取关节角，请按本机 Isaac Lab API 修改 record_frame()")

    if len(joint_pos) != len(JOINT_NAMES):
        raise ValueError(
            f"关节数量不匹配: 读到 {len(joint_pos)}，JOINT_NAMES 为 {len(JOINT_NAMES)}"
        )

    _records.append({"t": step * sim_dt, "positions": joint_pos})


def finalize_export() -> str:
    """仿真结束后调用，写入 JSON。"""
    if len(_records) < 10:
        raise ValueError(f"帧数不足 10，当前 {len(_records)}")

    out_dir = os.path.join(EXPORT_DIR, "trajectories")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, OUTPUT_NAME)

    payload = {
        "name": OUTPUT_NAME.replace(".json", ""),
        "fps": int(round(1 / _sim_dt)) if _sim_dt > 0 else 30,
        "joint_names": JOINT_NAMES,
        "frames": _records,
    }

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    print(f"[export] 已写入 {out_path}，共 {len(_records)} 帧")
    return out_path


# ----- 集成示例（粘贴到你的 Isaac Lab 脚本）-----
# from export_trajectory import record_frame, finalize_export
#
# for step in range(num_steps):
#     ...  # 你的仿真 step
#     record_frame(robot, step, sim_dt)
# finalize_export()

"""
方案 A — 从「已能跑通的 Isaac Lab 脚本」导出 Web 可播放数据

Web 端（方案 A）需要：
  robot_export/
    robot.urdf
    meshes/
    trajectories/demo_wave.json   ← 本脚本生成

用法：
1. 复制本文件 + export_trajectory.py 到训练项目根目录
2. 修改下方 CONFIG
3. 在你的仿真循环里调用 maybe_record(step, robot, sim_dt)
4. 循环结束后调用 finalize_export()
5. powershell -File scripts/verify-export.ps1 -ExportDir "<robot_export路径>"
"""

from __future__ import annotations

import os
import shutil
from typing import Any

import export_trajectory as traj
from export_trajectory import finalize_export, record_frame

# ===================== CONFIG（必须修改）=====================
EXPORT_DIR = r"H:\your_train_project\robot_export"

# 你的 URDF 源文件（导出时会复制到 robot_export/robot.urdf）
URDF_SRC = r"H:\your_train_project\assets\robot.urdf"
MESHES_SRC = r"H:\your_train_project\assets\meshes"

# 与 robot.urdf 中可动关节名完全一致（顺序与读到的 joint_pos 一致）
JOINT_NAMES: list[str] = [
    "left_arm_yaw",
    "left_arm_shoulder",
    "left_arm_elbow",
]

# 只导出仿真循环中的哪一段（步号，从 0 开始）
RECORD_START_STEP = 0
RECORD_END_STEP = None  # None 表示录到仿真结束

# 仿真步长（秒），与 Isaac Lab 里 sim.dt 一致
SIM_DT = 0.033
# ============================================================

_recording = False
_record_step_base = 0


def _sync_export_config() -> None:
    """将本文件 CONFIG 同步到 export_trajectory 模块。"""
    traj.EXPORT_DIR = EXPORT_DIR
    traj.JOINT_NAMES = JOINT_NAMES


def prepare_robot_export() -> None:
    """复制 URDF + meshes 到 robot_export（JSON 由 finalize_export 写入）。"""
    _sync_export_config()
    os.makedirs(os.path.join(EXPORT_DIR, "meshes"), exist_ok=True)
    os.makedirs(os.path.join(EXPORT_DIR, "trajectories"), exist_ok=True)

    if not os.path.isfile(URDF_SRC):
        raise FileNotFoundError(f"URDF 不存在: {URDF_SRC}")
    shutil.copy2(URDF_SRC, os.path.join(EXPORT_DIR, "robot.urdf"))

    if not os.path.isdir(MESHES_SRC):
        raise FileNotFoundError(f"meshes 目录不存在: {MESHES_SRC}")
    dst_meshes = os.path.join(EXPORT_DIR, "meshes")
    for name in os.listdir(MESHES_SRC):
        src = os.path.join(MESHES_SRC, name)
        dst = os.path.join(dst_meshes, name)
        if os.path.isdir(src):
            shutil.copytree(src, dst, dirs_exist_ok=True)
        else:
            shutil.copy2(src, dst)

    print(f"[prepare] 已复制 URDF 与 meshes -> {EXPORT_DIR}")


def maybe_record(global_step: int, robot: Any, sim_dt: float = SIM_DT) -> None:
    """
    在仿真主循环每步调用。

    global_step: 当前仿真步号（0, 1, 2, ...）
    robot: Isaac Lab articulation / 你的机器人对象
    """
    global _recording, _record_step_base

    if global_step < RECORD_START_STEP:
        return

    if RECORD_END_STEP is not None and global_step > RECORD_END_STEP:
        return

    if not _recording:
        _recording = True
        _record_step_base = global_step
        print(f"[record] 开始录制 step={global_step}")

    _sync_export_config()
    local_step = global_step - _record_step_base
    record_frame(robot, local_step, sim_dt)


# ----- 集成到你的 Isaac Lab 脚本（示例）-----
#
# from play_and_export import prepare_robot_export, maybe_record, finalize_export
#
# def main():
#     prepare_robot_export()      # 开始前调用一次
#     env, robot = ...            # 你的 Isaac Lab 初始化
#     sim_dt = env.cfg.sim.dt     # 或你的步长
#
#     for step in range(total_steps):
#         action = ...            # 你的控制逻辑（policy / 脚本动作）
#         env.step(action)
#         maybe_record(step, robot, sim_dt)
#
#     finalize_export()           # 循环结束后调用
#     print("交付目录:", EXPORT_DIR)

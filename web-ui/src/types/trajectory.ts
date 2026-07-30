/** 方案 A 关节轨迹格式，与 docs/cursor/schemas/trajectory.schema.json 一致 */

export interface TrajectoryFrame {
  t: number
  positions: number[]
}

export interface RobotTrajectory {
  name: string
  fps: number
  joint_names: string[]
  frames: TrajectoryFrame[]
}

export const ROBOT_URDF_URL = '/robot/robot.urdf'
export const ROBOT_TRAJECTORY_URL = '/robot/trajectories/demo_wave.json'

/**
 * URDF → Three.js 朝向校正（弧度）。
 * TY50 在未旋转时已 Y 对齐但倒挂，绕 X 轴 180° 翻正；底盘贴地。
 */
export const ROBOT_MODEL_EULER = {
  x: Math.PI,
  y: 0,
  z: 0,
} as const

/** 旋转后将模型最低点对齐到 y=0 网格面 */
export const ROBOT_ALIGN_TO_GROUND = true

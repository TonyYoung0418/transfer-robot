import type { LogLevel } from '@/types/log'
import type { ArmState, RobotRunState, WorkMode } from '@/types/dashboard'
import type { IoSignalType, SubsystemMotionState, CameraRole, RobotFace } from '@/types/manual'

export const LOG_LEVEL_LABELS: Record<LogLevel, string> = {
  normal: '正常',
  warning: '告警',
  error: '错误',
}

export const ROBOT_STATE_LABELS: Record<RobotRunState, string> = {
  idle: '待机',
  running: '运行中',
  alarm: '告警',
  offline: '离线',
}

export const ARM_STATE_LABELS: Record<ArmState, string> = {
  idle: '空闲',
  working: '作业中',
  alarm: '告警',
  offline: '离线',
}

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  manual: '手动模式',
  auto: '自动模式',
  none: '未选择',
}

export const IO_SIGNAL_TYPE_LABELS: Record<IoSignalType, string> = {
  switch: '开关',
  indicator: '指示灯',
  photoelectric: '光电传感器',
  'light-curtain': '安全光栅',
  'electronic-skin': '电子皮肤',
}

export const SUBSYSTEM_MOTION_LABELS: Record<SubsystemMotionState, string> = {
  idle: '空闲',
  moving: '运动中',
  error: '报错',
}

export const CAMERA_ROLE_LABELS: Record<CameraRole, string> = {
  vision: '视觉识别',
  safety: '安全检测',
}

export const ROBOT_FACE_LABELS: Record<RobotFace, string> = {
  front: '正面',
  back: '背面',
  top: '顶部',
  left: '左侧',
  right: '右侧',
}

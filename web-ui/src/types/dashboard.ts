export type RobotRunState = 'idle' | 'running' | 'alarm' | 'offline'
export type ArmState = 'idle' | 'working' | 'alarm' | 'offline'
export type WorkMode = 'manual' | 'auto' | 'none'

export interface DashboardSummary {
  robotState: RobotRunState
  workMode: WorkMode
  leftArmState: ArmState
  rightArmState: ArmState
  currentTask: string
  todayCompletedTasks: number
  activeAlarms: number
  plcConnected: boolean
  visionConnected: boolean
  sensorNormalCount: number
  sensorTotalCount: number
  lastUpdateTime: string
}

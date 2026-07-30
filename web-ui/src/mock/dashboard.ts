import type { DashboardSummary } from '@/types/dashboard'

export const dashboardSummary: DashboardSummary = {
  robotState: 'running',
  workMode: 'auto',
  leftArmState: 'working',
  rightArmState: 'idle',
  currentTask: '满卷下料 → 缓存架 A-03',
  todayCompletedTasks: 47,
  activeAlarms: 1,
  plcConnected: true,
  visionConnected: true,
  sensorNormalCount: 18,
  sensorTotalCount: 20,
  lastUpdateTime: new Date().toISOString(),
}

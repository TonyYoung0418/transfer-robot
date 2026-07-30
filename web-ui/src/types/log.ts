export type LogLevel = 'normal' | 'warning' | 'error'

/** 单条日志同时记录四项信息 */
export interface LogEntry {
  id: string
  timestamp: string
  /** 谁操作 */
  userOperation: string
  /** 执行了哪个设备功能 */
  deviceExecution: string
  /** 功能响应状态 */
  functionResponse: LogLevel
  /** 设备及传感器状态 */
  deviceStatus: LogLevel
}

export function logHasLevel(entry: LogEntry, level: LogLevel): boolean {
  return entry.functionResponse === level || entry.deviceStatus === level
}

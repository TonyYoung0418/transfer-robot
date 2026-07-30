import type { LogEntry } from '@/types/log'

function formatTime(offsetMinutes: number): string {
  const date = new Date()
  date.setMinutes(date.getMinutes() - offsetMinutes)
  return date.toISOString()
}

export const mockLogs: LogEntry[] = [
  {
    id: 'log-001',
    timestamp: formatTime(5),
    userOperation: '操作员',
    deviceExecution: '满卷抓取',
    functionResponse: 'normal',
    deviceStatus: 'normal',
  },
  {
    id: 'log-002',
    timestamp: formatTime(12),
    userOperation: '操作员',
    deviceExecution: '空卷上料',
    functionResponse: 'warning',
    deviceStatus: 'warning',
  },
  {
    id: 'log-003',
    timestamp: formatTime(20),
    userOperation: '管理员',
    deviceExecution: 'PLC 通信重连',
    functionResponse: 'error',
    deviceStatus: 'error',
  },
  {
    id: 'log-004',
    timestamp: formatTime(28),
    userOperation: '用户',
    deviceExecution: '状态巡检',
    functionResponse: 'normal',
    deviceStatus: 'normal',
  },
  {
    id: 'log-005',
    timestamp: formatTime(35),
    userOperation: '操作员',
    deviceExecution: '升降定位',
    functionResponse: 'normal',
    deviceStatus: 'normal',
  },
  {
    id: 'log-006',
    timestamp: formatTime(42),
    userOperation: '操作员',
    deviceExecution: '安全复位',
    functionResponse: 'normal',
    deviceStatus: 'warning',
  },
  {
    id: 'log-007',
    timestamp: formatTime(50),
    userOperation: '管理员',
    deviceExecution: '满卷搬运',
    functionResponse: 'normal',
    deviceStatus: 'warning',
  },
  {
    id: 'log-008',
    timestamp: formatTime(58),
    userOperation: '用户',
    deviceExecution: '抓取作业',
    functionResponse: 'warning',
    deviceStatus: 'normal',
  },
  {
    id: 'log-009',
    timestamp: formatTime(65),
    userOperation: '操作员',
    deviceExecution: '任务暂停',
    functionResponse: 'normal',
    deviceStatus: 'normal',
  },
  {
    id: 'log-010',
    timestamp: formatTime(72),
    userOperation: '管理员',
    deviceExecution: '动作终止',
    functionResponse: 'error',
    deviceStatus: 'error',
  },
]

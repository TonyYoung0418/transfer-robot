export type SchedulerState = 'idle' | 'ready' | 'blocked'
export type SchedulerOperation = 'load' | 'unload'
export type SchedulerLineId = '11' | '12'
export type SchedulerQueueState = 'waiting' | 'planned' | 'executing' | 'paused' | 'completed' | 'blocked' | 'cancelled'
export type SchedulerSignalKind = 'load-request' | 'line-ready' | 'camera-tube' | 'camera-rack'

export interface SchedulerSignal {
  id: string
  kind: SchedulerSignalKind
  source: string
  summary: string
  timestamp: string
  handled: boolean
  detail?: string
}

export interface SchedulerQueueItem {
  id: string
  title: string
  operation: SchedulerOperation
  line: SchedulerLineId | null
  spec: number
  rollCount: number
  state: SchedulerQueueState
  reason: string
  createdAt: string
  updatedAt: string
}

export interface SchedulerLineStatus {
  line: SchedulerLineId
  label: string
  state: 'idle' | 'waiting-load' | 'processing' | 'ready-unload' | 'blocked'
  detail: string
  pending: number
}

export interface SchedulerSlot {
  id: string
  label: string
  kind: 'slitter' | 'rack' | 'tube'
  spec: number
  occupied: boolean
  ready?: boolean
  reserved?: boolean
}

export interface RouteStop {
  stationId: string
  label: string
  action: 'pick' | 'place'
}

export interface SchedulerPlan {
  id: string
  state: Exclude<SchedulerState, 'idle'>
  title: string
  operation: SchedulerOperation
  reason: string
  spec: number
  sourceLabels: string[]
  targetLabels: string[]
  route: RouteStop[]
  distance: number
}

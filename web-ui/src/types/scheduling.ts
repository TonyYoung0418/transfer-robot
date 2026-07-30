export type SchedulerState = 'idle' | 'ready' | 'blocked'
export type SchedulerOperation = 'load' | 'unload'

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

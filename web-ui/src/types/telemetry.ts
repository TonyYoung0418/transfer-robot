export interface TelemetrySeries {
  key: string
  label: string
  unit: string
  color: string
  data: number[]
}

export interface SimulationParams {
  playbackSpeed: number
  collisionEnabled: boolean
  agvMaxSpeed: number
  armSafetyGap: number
  refreshRate: number
}

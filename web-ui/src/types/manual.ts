export type IoSignalType =
  | 'switch'
  | 'indicator'
  | 'photoelectric'
  | 'light-curtain'
  | 'electronic-skin'

export type SubsystemMotionState = 'idle' | 'moving' | 'error'

export type ControlSubsystem = 'arm' | 'chassis' | 'camera' | 'io'

export type CameraRole = 'vision' | 'safety'

export type RobotFace = 'front' | 'back' | 'top' | 'left' | 'right'

export interface IoSignal {
  id: string
  name: string
  type: IoSignalType
  module: string
  channel: string
  value: boolean
  remark?: string
}

export interface RobotCamera {
  id: string
  name: string
  role: CameraRole
  purpose: string
  face: RobotFace
  online: boolean
  streamUrl: string
}

export interface AgvStatus {
  id: string
  name: string
  state: SubsystemMotionState
  battery: number
  position: string
  speed: number
  errorMessage?: string
}

export interface RobotArmStatus {
  id: 'left' | 'right'
  name: string
  state: SubsystemMotionState
  currentAction?: string
  errorMessage?: string
}

export interface ControlAction {
  id: string
  subsystem: ControlSubsystem
  label: string
  description: string
  critical?: boolean
}

export interface ManualPerception {
  cameras: RobotCamera[]
  ioSignals: IoSignal[]
  agv: AgvStatus
  arms: RobotArmStatus[]
}

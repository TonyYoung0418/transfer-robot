import type { ProcessFlowStep } from '@/types/auto'

/** 地图工位类型 */
export type StationType = 'slitter' | 'rack' | 'tube'

export interface MapStation {
  id: string
  label: string
  type: StationType
  /** 基于 1200×800 虚拟地图的坐标 */
  x: number
  y: number
}

export type WorkflowComposeMode = 'map' | 'constraint'

export interface WorkflowPaletteItem {
  id: string
  label: string
  description?: string
  source: 'builtin' | 'template'
}

export interface WorkflowCanvasSnapshot {
  nodes: unknown[]
  edges: unknown[]
}

export interface SavedWorkflowTask {
  id: string
  name: string
  mode: WorkflowComposeMode
  canvas?: WorkflowCanvasSnapshot
  constraint?: WorkflowConstraintForm
  steps: ProcessFlowStep[]
  updatedAt: string
}

/** 约束式编排：逐条录入搬运指令，组合成工艺流程 */
export type ConstraintInstructionType =
  | 'load-single'
  | 'load-double'
  | 'unload-single'
  | 'unload-double'

export interface ConstraintInstruction {
  id: string
  type: ConstraintInstructionType
  start1: string
  end1: string
  start2?: string
  end2?: string
}

export interface WorkflowConstraintForm {
  name: string
  instructions: ConstraintInstruction[]
}

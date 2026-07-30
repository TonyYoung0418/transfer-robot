/** 动作分级：基础动作 → 技能 → 模板 → 任务（实现参考） */

import type { FlowNodeKind } from '@/types/flow'

export type TaskRunState = 'idle' | 'running' | 'paused' | 'completed' | 'cancelled'

export type AutoMainTab = 'execute' | 'edit'

export type AutoEditTab = 'workflow' | 'skill'

export interface ProcessFlowStep {
  id: string
  order: number
  action: string
  target: string
  armState: string
}

/** 调度系统根据约束与现场空位实时生成的自动任务 */
export interface AutoTask {
  id: string
  processName: string
  steps: ProcessFlowStep[]
}

export interface SkillFlowNodeData {
  label: string
  nodeKind: FlowNodeKind
  paletteId?: string
}

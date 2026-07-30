import type { TaskRunState } from '@/types/auto'

export const TASK_RUN_STATE_LABELS: Record<TaskRunState, string> = {
  idle: '待执行',
  running: '执行中',
  paused: '已暂停',
  completed: '已完成',
  cancelled: '已撤销',
}

/** 动作分级：基础动作 → 技能 → 模板 → 任务 */
export const ACTION_HIERARCHY = [
  {
    key: 'basic',
    label: '基础动作',
    desc: '机械臂 / 视觉 / AGV 等最底层控制指令',
  },
  {
    key: 'skill',
    label: '技能',
    desc: '多个基础动作组合成的独立功能单元',
  },
  {
    key: 'template',
    label: '模板',
    desc: '多个技能组合，面向用户选用的任务积木',
  },
  {
    key: 'task',
    label: '任务',
    desc: '最终执行单元，由模板编排或调度系统生成',
  },
] as const

export const USER_TASK_EDIT_FORMS = [
  {
    key: 'map',
    label: '地图拖动 · 连线',
    desc: '基于场地地图，拖入模板并连线至工位，定义目标与时序',
  },
  {
    key: 'constraint',
    label: '约束条件 · 自动生成',
    desc: '逐条录入上料/卸料指令，组合成完整工艺流程',
  },
] as const

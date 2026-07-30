import { instructionTypeLabel } from '@/constants/constraintInstructions'
import { mapStations } from '@/mock/workflowMap'
import type { ProcessFlowStep } from '@/types/auto'
import type { ConstraintInstruction, ConstraintInstructionType } from '@/types/workflow'

export function tubeStationOptions() {
  return mapStations.filter((s) => s.type === 'tube').map((s) => s.label)
}

export function slitterStationOptions() {
  return mapStations.filter((s) => s.type === 'slitter').map((s) => s.label)
}

export function rackStationOptions() {
  return mapStations.filter((s) => s.type === 'rack').map((s) => s.label)
}

export function stationDisplay(label: string): string {
  const st = mapStations.find((s) => s.label === label)
  if (!st) return label
  if (st.type === 'tube') return `${label} 辅料架`
  if (st.type === 'slitter') return `${label} 分切机`
  return `${label} 成品架`
}

export function formatInstructionPoints(instruction: ConstraintInstruction): {
  startText: string
  endText: string
} {
  const starts = [instruction.start1, instruction.start2].filter(Boolean) as string[]
  const ends = [instruction.end1, instruction.end2].filter(Boolean) as string[]
  return {
    startText: starts.map(stationDisplay).join('，'),
    endText: ends.map(stationDisplay).join('，'),
  }
}

function stationType(label: string) {
  return mapStations.find((s) => s.label === label)?.type
}

export function validateInstruction(instruction: Omit<ConstraintInstruction, 'id'>): string | null {
  const { type, start1, end1, start2, end2 } = instruction
  const isDouble = type.endsWith('double')

  if (!start1 || !end1) return '请完整选择起点与终点'
  if (isDouble && (!start2 || !end2)) return '双卷指令需选择两个起点和两个终点'

  if (type.startsWith('load')) {
    if (stationType(start1) !== 'tube' || (start2 && stationType(start2) !== 'tube')) {
      return '上料指令的起点应为辅料架工位'
    }
    if (stationType(end1) !== 'slitter' || (end2 && stationType(end2) !== 'slitter')) {
      return '上料指令的终点应为分切机工位'
    }
  } else {
    if (stationType(start1) !== 'slitter' || (start2 && stationType(start2) !== 'slitter')) {
      return '卸料指令的起点应为分切机工位'
    }
    if (stationType(end1) !== 'rack' || (end2 && stationType(end2) !== 'rack')) {
      return '卸料指令的终点应为成品架工位'
    }
  }

  return null
}

function appendLoadSteps(
  steps: ProcessFlowStep[],
  tube: string,
  slitter: string,
  orderStart: number,
  foldArm: boolean,
): number {
  let order = orderStart
  const armState = foldArm ? '各自收臂' : '不收臂'
  steps.push(
    { id: `ci-${order}`, order, action: '移动 AGV', target: stationDisplay(tube), armState },
    { id: `ci-${order + 1}`, order: order + 1, action: '空卷取卷', target: stationDisplay(tube), armState: '不收臂' },
    { id: `ci-${order + 2}`, order: order + 2, action: '移动 AGV', target: stationDisplay(slitter), armState },
    { id: `ci-${order + 3}`, order: order + 3, action: '分切机上卷', target: stationDisplay(slitter), armState: '不收臂' },
  )
  return order + 4
}

function appendUnloadSteps(
  steps: ProcessFlowStep[],
  slitter: string,
  rack: string,
  orderStart: number,
  foldArm: boolean,
): number {
  let order = orderStart
  const armState = foldArm ? '各自收臂' : '不收臂'
  steps.push(
    { id: `ci-${order}`, order, action: '移动 AGV', target: stationDisplay(slitter), armState },
    { id: `ci-${order + 1}`, order: order + 1, action: '满卷取卷', target: stationDisplay(slitter), armState: '不收臂' },
    { id: `ci-${order + 2}`, order: order + 2, action: '移动 AGV', target: stationDisplay(rack), armState },
    { id: `ci-${order + 3}`, order: order + 3, action: '成品架放卷', target: stationDisplay(rack), armState: '不收臂' },
  )
  return order + 4
}

export function buildStepsFromInstructions(instructions: ConstraintInstruction[]): ProcessFlowStep[] {
  const steps: ProcessFlowStep[] = []
  let order = 1

  instructions.forEach((instruction, index) => {
    const foldNext = index > 0
    if (instruction.type === 'load-single') {
      order = appendLoadSteps(steps, instruction.start1, instruction.end1, order, foldNext)
    } else if (instruction.type === 'load-double') {
      order = appendLoadSteps(steps, instruction.start1, instruction.end1, order, foldNext)
      order = appendLoadSteps(steps, instruction.start2!, instruction.end2!, order, true)
    } else if (instruction.type === 'unload-single') {
      order = appendUnloadSteps(steps, instruction.start1, instruction.end1, order, foldNext)
    } else {
      order = appendUnloadSteps(steps, instruction.start1, instruction.end1, order, foldNext)
      order = appendUnloadSteps(steps, instruction.start2!, instruction.end2!, order, true)
    }
  })

  return steps.map((step, idx) => ({ ...step, order: idx + 1, id: `step-${idx + 1}` }))
}

export function defaultDraftForType(type: ConstraintInstructionType) {
  const isLoad = type.startsWith('load')
  const tubes = tubeStationOptions()
  const slitters = slitterStationOptions()
  const racks = rackStationOptions()
  const isDouble = type.endsWith('double')

  if (isLoad) {
    return {
      start1: tubes[0] ?? '',
      end1: slitters[0] ?? '',
      start2: isDouble ? tubes[1] ?? '' : undefined,
      end2: isDouble ? slitters[1] ?? '' : undefined,
    }
  }

  return {
    start1: slitters[0] ?? '',
    end1: racks[0] ?? '',
    start2: isDouble ? slitters[1] ?? '' : undefined,
    end2: isDouble ? racks[1] ?? '' : undefined,
  }
}

export function instructionSummaryRow(instruction: ConstraintInstruction) {
  const { startText, endText } = formatInstructionPoints(instruction)
  return {
    id: instruction.id,
    order: 0,
    typeLabel: instructionTypeLabel(instruction.type),
    startText,
    endText,
  }
}

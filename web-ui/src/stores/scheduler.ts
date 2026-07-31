import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { mapStations } from '@/mock/workflowMap'
import { useAutoStore } from '@/stores/auto'
import { useUserBomStore } from '@/stores/userBom'
import type { AutoTask, ProcessFlowStep } from '@/types/auto'
import type {
  RouteStop,
  SchedulerLineId,
  SchedulerLineStatus,
  SchedulerOperation,
  SchedulerPlan,
  SchedulerQueueItem,
  SchedulerQueueState,
  SchedulerSignal,
  SchedulerSignalKind,
  SchedulerSlot,
} from '@/types/scheduling'

const LINE_STATIONS = {
  '12': ['12A1', '12N', '12A3', '12A4', '12B1', '12B2', '12B3', '12B4'],
  '11': ['11A1', '11A2', '11N', '11A4', '11B1', '11B2', '11B3', '11B4'],
} as const

const initialRackOccupancy = new Set(['1-1', '1-2', '2-3', '3-5'])
const tubeLabels = mapStations.filter((station) => station.type === 'tube').map((station) => station.label)

type LineId = SchedulerLineId

function lineOfStation(label: string): LineId {
  return label.startsWith('11') ? '11' : '12'
}

function distanceBetween(fromLabel: string, toLabel: string) {
  const from = mapStations.find((station) => station.label === fromLabel)
  const to = mapStations.find((station) => station.label === toLabel)
  if (!from || !to) return Number.POSITIVE_INFINITY
  return Math.hypot(to.x - from.x, to.y - from.y)
}

function routeDistance(labels: string[]) {
  return labels.slice(1).reduce((sum, label, index) => sum + distanceBetween(labels[index]!, label), 0)
}

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items]
  return items.flatMap((item, index) =>
    permutations(items.filter((_, itemIndex) => itemIndex !== index)).map((rest) => [item, ...rest]),
  )
}

function combinations<T>(items: T[], count: number): T[][] {
  if (count === 1) return items.map((item) => [item])
  const result: T[][] = []
  for (let index = 0; index <= items.length - count; index += 1) {
    combinations(items.slice(index + 1), count - 1).forEach((rest) => {
      result.push([items[index]!, ...rest])
    })
  }
  return result
}

function findShortestRoute(sources: string[], targets: string[]) {
  const candidates = permutations(sources).flatMap((sourceOrder) =>
    permutations(targets).map((targetOrder) => [...sourceOrder, ...targetOrder]),
  )
  return candidates.reduce((best, candidate) =>
    routeDistance(candidate) < routeDistance(best) ? candidate : best,
  )
}

export const useSchedulerStore = defineStore('scheduler', () => {
  const autoStore = useAutoStore()
  const userBomStore = useUserBomStore()
  const operation = ref<SchedulerOperation>('unload')
  const demoSpec = ref(1241)
  const plan = ref<SchedulerPlan | null>(null)
  const eventLog = ref<string[]>(['等待现场信号'])
  const rackOccupancy = ref(new Set(initialRackOccupancy))
  const tubeOccupancy = ref(new Set(tubeLabels))
  const readySources = ref<string[]>([])
  const loadTargets = ref<string[]>([])
  const loadedSlitters = ref<string[]>([])
  const loadLineQueue = ref<LineId[]>([])
  const unloadLineQueue = ref<LineId[]>([])
  const signalHistory = ref<SchedulerSignal[]>([])
  const taskQueue = ref<SchedulerQueueItem[]>([])
  const completedTrips = ref(0)
  const paused = ref(false)

  const pendingRollCount = computed(() =>
    operation.value === 'unload' ? readySources.value.length : loadTargets.value.length,
  )
  const pendingTripCount = computed(() => Math.ceil(pendingRollCount.value / 2))
  const activeUnloadLine = computed(() => unloadLineQueue.value[0] ?? null)
  const activeLoadLine = computed(() => loadLineQueue.value[0] ?? null)
  const activeUnloadRollCount = computed(() =>
    activeUnloadLine.value
      ? readySources.value.filter((label) => lineOfStation(label) === activeUnloadLine.value).length
      : 0,
  )
  const activeLoadRollCount = computed(() =>
    activeLoadLine.value
      ? loadTargets.value.filter((label) => lineOfStation(label) === activeLoadLine.value).length
      : 0,
  )
  const matchingTubeCount = computed(() =>
    userBomStore.bom.tube.filter((slot) => (slot.productLength ?? 0) === demoSpec.value).length,
  )
  const matchingSlitterCount = computed(() =>
    userBomStore.bom.slitter.filter((slot) => (slot.rollerLength ?? 0) === demoSpec.value).length,
  )
  const matchingRackCount = computed(() =>
    userBomStore.bom.rack.filter((slot) => (slot.productLength ?? 0) === demoSpec.value).length,
  )

  const systemStatus = computed<'idle' | 'waiting' | 'executing' | 'paused' | 'blocked'>(() => {
    if (paused.value) return 'paused'
    if (autoStore.runState === 'running') return 'executing'
    if (plan.value?.state === 'blocked') return 'blocked'
    if (pendingRollCount.value > 0) return 'waiting'
    return 'idle'
  })

  const systemStatusLabel = computed(() => ({
    idle: '空闲',
    waiting: '等待信号',
    executing: '执行中',
    paused: '已暂停',
    blocked: '已阻塞',
  }[systemStatus.value]))

  const lineStatuses = computed<SchedulerLineStatus[]>(() =>
    (['11', '12'] as LineId[]).map((line) => {
      const waitingLoad = loadTargets.value.filter((label) => lineOfStation(label) === line).length
      const readyUnload = readySources.value.filter((label) => lineOfStation(label) === line).length
      const processing = loadedSlitters.value.filter((label) => lineOfStation(label) === line).length
      const isActive = activeLoadLine.value === line || activeUnloadLine.value === line

      if (plan.value?.state === 'blocked' && isActive) {
        return { line, label: `${line} 线`, state: 'blocked', detail: plan.value.reason, pending: Math.max(waitingLoad, readyUnload) }
      }
      if (readyUnload > 0) {
        return { line, label: `${line} 线`, state: 'ready-unload', detail: `${readyUnload} 个工位待卸料`, pending: readyUnload }
      }
      if (processing > 0) {
        return { line, label: `${line} 线`, state: 'processing', detail: `${processing} 个工位分切中`, pending: processing }
      }
      if (waitingLoad > 0) {
        return { line, label: `${line} 线`, state: 'waiting-load', detail: `${waitingLoad} 个工位待上料`, pending: waitingLoad }
      }
      return { line, label: `${line} 线`, state: 'idle', detail: '无待处理信号', pending: 0 }
    }),
  )

  const availableTubeCount = computed(() =>
    tubeSlots.value.filter((slot) => slot.occupied && slot.spec === demoSpec.value).length,
  )
  const availableRackCount = computed(() =>
    rackSlots.value.filter((slot) => !slot.occupied && slot.spec === demoSpec.value).length,
  )

  const rackSlots = computed<SchedulerSlot[]>(() =>
    userBomStore.bom.rack.map((slot) => ({
      id: slot.id,
      label: slot.label,
      kind: 'rack',
      spec: slot.productLength ?? 0,
      occupied: rackOccupancy.value.has(slot.label),
      reserved: plan.value?.operation === 'unload' && plan.value.targetLabels.includes(slot.label),
    })),
  )

  const tubeSlots = computed<SchedulerSlot[]>(() =>
    userBomStore.bom.tube.map((slot) => ({
      id: slot.id,
      label: slot.label,
      kind: 'tube',
      spec: slot.productLength ?? 0,
      occupied: tubeOccupancy.value.has(slot.label),
      reserved: plan.value?.operation === 'load' && plan.value.sourceLabels.includes(slot.label),
    })),
  )

  const slitterSlots = computed<SchedulerSlot[]>(() =>
    userBomStore.bom.slitter.map((slot) => {
      const isReady = readySources.value.includes(slot.label)
      const isLoaded = loadedSlitters.value.includes(slot.label)
      return {
        id: slot.id,
        label: slot.label,
        kind: 'slitter',
        spec: slot.rollerLength ?? 0,
        occupied: isReady || isLoaded,
        ready: isReady,
        reserved: plan.value?.operation === 'load' && plan.value.targetLabels.includes(slot.label),
      }
    }),
  )

  function addLog(message: string) {
    const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
    eventLog.value = [`${time}  ${message}`, ...eventLog.value].slice(0, 6)
  }

  function recordSignal(kind: SchedulerSignalKind, source: string, summary: string, detail?: string) {
    const timestamp = new Date().toISOString()
    const signal: SchedulerSignal = {
      id: `signal-${Date.now()}-${signalHistory.value.length}`,
      kind,
      source,
      summary,
      detail,
      timestamp,
      handled: false,
    }
    signalHistory.value = [signal, ...signalHistory.value].slice(0, 24)
  }

  function upsertTask(item: SchedulerQueueItem) {
    const index = taskQueue.value.findIndex((task) => task.id === item.id)
    if (index < 0) {
      taskQueue.value = [item, ...taskQueue.value].slice(0, 30)
      return
    }
    const next = [...taskQueue.value]
    next[index] = item
    taskQueue.value = next
  }

  function updateTaskState(id: string, state: SchedulerQueueState, reason?: string) {
    const current = taskQueue.value.find((task) => task.id === id)
    if (!current) return
    upsertTask({
      ...current,
      state,
      reason: reason ?? current.reason,
      updatedAt: new Date().toISOString(),
    })
  }

  function makeQueueItem(
    result: SchedulerPlan,
    state: SchedulerQueueState,
    reason: string,
  ): SchedulerQueueItem {
    const line = result.operation === 'load'
      ? activeLoadLine.value
      : activeUnloadLine.value
    const timestamp = new Date().toISOString()
    return {
      id: result.id,
      title: result.title,
      operation: result.operation,
      line,
      spec: result.spec,
      rollCount: result.sourceLabels.length,
      state,
      reason,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
  }

  function compileTask(result: SchedulerPlan): AutoTask {
    const steps: ProcessFlowStep[] = []
    result.route.forEach((stop) => {
      const isPick = stop.action === 'pick'
      steps.push({
        id: `step-${steps.length + 1}`,
        order: steps.length + 1,
        action: '移动 AGV',
        target: stop.label,
        armState: isPick ? '不收臂' : '各自收臂',
      })
      steps.push({
        id: `step-${steps.length + 1}`,
        order: steps.length + 1,
        action: result.operation === 'load'
          ? (isPick ? '空卷取卷' : '分切机上卷')
          : (isPick ? '满卷取卷' : '成品架放卷'),
        target: stop.label,
        armState: '不收臂',
      })
    })
    return {
      id: result.id,
      processName: `自动调度_${result.operation === 'load' ? '上料' : '卸料'}_${result.spec}mm_${result.sourceLabels.length === 2 ? '双卷' : '单卷'}_第${completedTrips.value + 1}趟`,
      steps,
    }
  }

  function simulateLineReady(line: '11' | '12') {
    const sources = LINE_STATIONS[line].filter(
      (label) => (userBomStore.getSlitter(label)?.rollerLength ?? 0) === demoSpec.value,
    )
    if (sources.length === 0) {
      addLog(`${line}线没有配置 ${demoSpec.value} mm 工位，未生成卸料信号`)
      return
    }
    readySources.value = [...new Set([...readySources.value, ...sources])]
    recordSignal('line-ready', `${line}线 IO`, `${line} 线分切完成信号`, `${sources.length} 个匹配规格工位待卸料`)
    const lineStations = new Set<string>(sources)
    loadTargets.value = loadTargets.value.filter((label) => !lineStations.has(label))
    loadedSlitters.value = [...new Set([...loadedSlitters.value, ...sources])]
    if (!unloadLineQueue.value.includes(line)) {
      unloadLineQueue.value = [...unloadLineQueue.value, line]
    }
    plan.value = null
    addLog(`${line} 线完成信号已触发：${sources.length} 个工位待卸料，队列：${unloadLineQueue.value.map((item) => `${item}线`).join(' → ')}`)
  }

  function simulateSingleReady() {
    if ((userBomStore.getSlitter('12A1')?.rollerLength ?? 0) !== demoSpec.value) {
      addLog(`12A1 长度不匹配 ${demoSpec.value} mm，未生成卸料信号`)
      return
    }
    readySources.value = [...new Set([...readySources.value, '12A1'])]
    recordSignal('line-ready', '12A1 传感器', '单工位分切完成信号', '12A1 待卸料')
    loadTargets.value = loadTargets.value.filter((label) => label !== '12A1')
    loadedSlitters.value = [...new Set([...loadedSlitters.value, '12A1'])]
    if (!unloadLineQueue.value.includes('12')) unloadLineQueue.value = [...unloadLineQueue.value, '12']
    plan.value = null
    addLog('单工位完成信号已触发：12A1')
  }

  function simulateLineNeedsLoad(line: '11' | '12') {
    const targets = LINE_STATIONS[line].filter(
      (label) =>
        (userBomStore.getSlitter(label)?.rollerLength ?? 0) === demoSpec.value &&
        !readySources.value.includes(label) &&
        !loadedSlitters.value.includes(label),
    )
    loadTargets.value = [...new Set([...loadTargets.value, ...targets])]
    recordSignal('load-request', `${line}线 IO`, `${line} 线上料请求`, `${targets.length} 个工位等待空筒`)
    if (targets.length > 0 && !loadLineQueue.value.includes(line)) {
      loadLineQueue.value = [...loadLineQueue.value, line]
    }
    plan.value = null
    addLog(`${line} 线上料请求已触发：${targets.length} 个工位需要空筒，队列：${loadLineQueue.value.map((item) => `${item}线`).join(' → ')}`)
  }

  function simulateSingleLoadNeed() {
    if ((userBomStore.getSlitter('12A1')?.rollerLength ?? 0) !== demoSpec.value) {
      addLog(`12A1 长度不匹配 ${demoSpec.value} mm，未生成上料请求`)
      return
    }
    if (!readySources.value.includes('12A1') && !loadedSlitters.value.includes('12A1')) {
      loadTargets.value = [...new Set([...loadTargets.value, '12A1'])]
      if (!loadLineQueue.value.includes('12')) loadLineQueue.value = [...loadLineQueue.value, '12']
    }
    recordSignal('load-request', '12A1 传感器', '单工位上料请求', '12A1 等待空筒')
    plan.value = null
    addLog('单工位上料请求已触发：12A1')
  }

  function keepSingleMatchingTarget() {
    const matchingLabels = userBomStore.bom.rack
      .filter((slot) => (slot.productLength ?? 0) === demoSpec.value)
      .map((slot) => slot.label)
    const availableLabel = matchingLabels.find((label) => !initialRackOccupancy.has(label))
    rackOccupancy.value = new Set([
      ...initialRackOccupancy,
      ...matchingLabels.filter((label) => label !== availableLabel),
    ])
    plan.value = null
    recordSignal('camera-rack', '全局相机', '成品架空位识别结果', availableLabel ? `仅 ${availableLabel} 可用` : '没有可用匹配成品位')
    addLog(
      availableLabel
        ? `相机空位模拟：${demoSpec.value} mm 仅 ${availableLabel} 可用`
        : `空位模拟失败：未配置 ${demoSpec.value} mm 成品位`,
    )
  }

  function setOperation(nextOperation: SchedulerOperation) {
    if (plan.value) cancelCurrentPlan()
    operation.value = nextOperation
    addLog(nextOperation === 'load' ? '已切换至空筒上料调度' : '已切换至成品卷卸料调度')
  }

  function makeBlockedPlan(title: string, reason: string, sources: string[]) {
    const blockedPlan: SchedulerPlan = {
      id: `schedule-${Date.now()}`,
      state: 'blocked',
      title,
      operation: operation.value,
      reason,
      spec: demoSpec.value,
      sourceLabels: sources,
      targetLabels: [],
      route: [],
      distance: 0,
    }
    plan.value = blockedPlan
    upsertTask(makeQueueItem(blockedPlan, 'blocked', reason))
    addLog(`调度阻塞：${reason}`)
  }

  function queueReadyLines(lines: LineId[]) {
    const queued = new Set(unloadLineQueue.value)
    unloadLineQueue.value = [...unloadLineQueue.value, ...lines.filter((line) => !queued.has(line))]
  }

  function ensureUnloadQueue() {
    if (unloadLineQueue.value.length > 0) return
    const pendingLines = [...new Set(readySources.value.map(lineOfStation))]
    queueReadyLines(pendingLines)
  }

  function ensureLoadQueue() {
    if (loadLineQueue.value.length > 0) return
    const pendingLines = [...new Set(loadTargets.value.map(lineOfStation))]
    const queued = new Set(loadLineQueue.value)
    loadLineQueue.value = [...loadLineQueue.value, ...pendingLines.filter((line) => !queued.has(line))]
  }

  function generatePlan() {
    if (paused.value) {
      addLog('调度已暂停，本次未执行规划')
      return
    }

    const isLoad = operation.value === 'load'
    if (isLoad) ensureLoadQueue()
    else ensureUnloadQueue()
    const sources = isLoad
      ? tubeSlots.value.filter((slot) => slot.occupied && slot.spec === demoSpec.value).map((slot) => slot.label)
      : readySources.value.filter((label) => lineOfStation(label) === activeUnloadLine.value)
    const targets = isLoad
      ? loadTargets.value.filter(
        (label) =>
          lineOfStation(label) === activeLoadLine.value &&
          !readySources.value.includes(label) &&
          !loadedSlitters.value.includes(label),
      )
      : rackSlots.value.filter((slot) => !slot.occupied && slot.spec === demoSpec.value).map((slot) => slot.label)

    if (sources.length === 0) {
      makeBlockedPlan('暂无可调度任务', isLoad ? '原料架没有可用空筒' : '尚未收到分切机完成信号', [])
      return
    }
    if (targets.length === 0) {
      makeBlockedPlan(
        isLoad ? '暂无需上料工位' : '暂无可用成品位',
        isLoad
          ? '没有空闲分切机工位需要上空筒'
          : `没有与 ${demoSpec.value} mm 严格匹配的成品架空位，${activeUnloadLine.value ?? '-'} 线剩余 ${sources.length} 卷等待调度`,
        sources,
      )
      return
    }

    const batchSize = Math.min(2, sources.length, targets.length)
    const candidateRoutes = combinations(sources, batchSize).flatMap((sourceGroup) =>
      combinations(targets, batchSize).map((targetGroup) => findShortestRoute(sourceGroup, targetGroup)),
    )
    const bestRoute = candidateRoutes.reduce((best, route) =>
      routeDistance(route) < routeDistance(best) ? route : best,
    )
    const sourceLabels = bestRoute.slice(0, batchSize)
    const route: RouteStop[] = bestRoute.map((label, index) => ({
      stationId: mapStations.find((station) => station.label === label)?.id ?? label,
      label,
      action: index < batchSize ? 'pick' : 'place',
    }))
    const targetLabels = route.filter((stop) => stop.action === 'place').map((stop) => stop.label)
    const result: SchedulerPlan = {
      id: `schedule-${Date.now()}`,
      state: 'ready',
      title: `${batchSize === 2 ? '双卷' : '单卷'}${isLoad ? '上料' : '卸料'}任务 · 第 ${completedTrips.value + 1} 趟`,
      operation: operation.value,
      reason: isLoad
        ? '已选择相同长度的空筒与空闲分切机工位，并选择最短取放顺序'
        : '分切机已完成，已选择相同长度的成品架空位并选择最短取放顺序',
      spec: demoSpec.value,
      sourceLabels,
      targetLabels,
      route,
      distance: Math.round(routeDistance(bestRoute) * 10) / 10,
    }
    plan.value = result
    upsertTask(makeQueueItem(result, 'planned', result.reason))
    autoStore.addUserTask(compileTask(result))
    addLog(`已生成${batchSize === 2 ? '双卷' : '单卷'}${isLoad ? '上料' : '卸料'}任务：${bestRoute.join(' → ')}`)
  }

  function completePlan() {
    if (paused.value || !plan.value || plan.value.state !== 'ready') return
    const finishedPlan = plan.value
    updateTaskState(finishedPlan.id, 'completed', '任务已完成')
    if (finishedPlan.operation === 'load') {
      tubeOccupancy.value = new Set(
        [...tubeOccupancy.value].filter((label) => !finishedPlan.sourceLabels.includes(label)),
      )
      loadTargets.value = loadTargets.value.filter((label) => !finishedPlan.targetLabels.includes(label))
      loadedSlitters.value = [...new Set([...loadedSlitters.value, ...finishedPlan.targetLabels])]

      const activeLine = activeLoadLine.value
      if (activeLine && !loadTargets.value.some((label) => lineOfStation(label) === activeLine)) {
        loadLineQueue.value = loadLineQueue.value.slice(1)
        const nextLine = loadLineQueue.value[0]
        addLog(nextLine ? `${activeLine} 线上料完成，切换至 ${nextLine} 线` : `${activeLine} 线上料完成`)
      }

      // In the demo, an entire loaded batch immediately advances to the completion signal.
      // Production wiring will replace this transition with the slitter's real sensor input.
      if (loadTargets.value.length === 0 && loadedSlitters.value.length > 0) {
        readySources.value = [...new Set([...readySources.value, ...loadedSlitters.value])]
        queueReadyLines([...new Set(loadedSlitters.value.map(lineOfStation))])
        addLog(`上料队列已完成，已模拟分切完成信号：${loadedSlitters.value.length} 个工位待卸料`)
        loadedSlitters.value = []
      }
    } else {
      rackOccupancy.value = new Set([...rackOccupancy.value, ...finishedPlan.targetLabels])
      readySources.value = readySources.value.filter((label) => !finishedPlan.sourceLabels.includes(label))
      loadedSlitters.value = loadedSlitters.value.filter((label) => !finishedPlan.sourceLabels.includes(label))
      const activeLine = activeUnloadLine.value
      if (activeLine && !readySources.value.some((label) => lineOfStation(label) === activeLine)) {
        unloadLineQueue.value = unloadLineQueue.value.slice(1)
        const nextLine = unloadLineQueue.value[0]
        addLog(nextLine ? `${activeLine} 线卸料完成，切换至 ${nextLine} 线` : `${activeLine} 线卸料完成`)
      }
    }
    completedTrips.value += 1
    const remaining = finishedPlan.operation === 'load' ? loadTargets.value.length : readySources.value.length
    addLog(`第 ${completedTrips.value} 趟完成，剩余 ${remaining} 个工位待调度`)
    plan.value = null
    autoStore.resetRunState()
    if (remaining > 0) generatePlan()
  }

  function togglePaused() {
    paused.value = !paused.value
    addLog(paused.value ? '调度队列已暂停' : '调度队列已恢复')
    if (!paused.value && !plan.value && pendingRollCount.value > 0) generatePlan()
  }

  function cancelCurrentPlan() {
    if (!plan.value) return
    updateTaskState(plan.value.id, 'cancelled', '任务已取消')
    autoStore.removeUserTask(plan.value.id)
    plan.value = null
    addLog('当前规划已取消，来源位与目标位已释放')
  }

  function resetDemo() {
    readySources.value = []
    loadTargets.value = []
    loadedSlitters.value = []
    loadLineQueue.value = []
    unloadLineQueue.value = []
    signalHistory.value = []
    taskQueue.value = []
    tubeOccupancy.value = new Set(tubeLabels)
    rackOccupancy.value = new Set(initialRackOccupancy)
    plan.value = null
    completedTrips.value = 0
    paused.value = false
    eventLog.value = ['等待现场信号']
  }

  return {
    operation,
    demoSpec,
    plan,
    eventLog,
    rackSlots,
    tubeSlots,
    slitterSlots,
    loadTargets,
    loadedSlitters,
    loadLineQueue,
    unloadLineQueue,
    activeLoadLine,
    activeUnloadLine,
    activeLoadRollCount,
    activeUnloadRollCount,
    pendingRollCount,
    pendingTripCount,
    completedTrips,
    paused,
    systemStatus,
    systemStatusLabel,
    lineStatuses,
    signalHistory,
    taskQueue,
    availableTubeCount,
    availableRackCount,
    matchingTubeCount,
    matchingSlitterCount,
    matchingRackCount,
    setOperation,
    simulateLineReady,
    simulateSingleReady,
    simulateLineNeedsLoad,
    simulateSingleLoadNeed,
    keepSingleMatchingTarget,
    generatePlan,
    completePlan,
    togglePaused,
    cancelCurrentPlan,
    resetDemo,
  }
})

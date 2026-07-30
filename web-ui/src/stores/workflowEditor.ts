import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { ElMessage } from 'element-plus'
import {
  mapStations,
} from '@/mock/workflowMap'
import { useFlowEditorStore } from '@/stores/flowEditor'
import { buildStepsFromInstructions } from '@/utils/constraintInstructions'
import type { AutoTask, ProcessFlowStep } from '@/types/auto'
import type {
  SavedWorkflowTask,
  WorkflowComposeMode,
  WorkflowConstraintForm,
} from '@/types/workflow'

const STORAGE_KEY = 'robot-os-workflow-map-draft'

interface WorkflowMapDraft {
  mapNodes: unknown[]
  mapEdges: unknown[]
  taskName: string
  savedWorkflows: SavedWorkflowTask[]
  composeMode: WorkflowComposeMode
  constraintForm?: WorkflowConstraintForm
}

function buildStationNodes(): unknown[] {
  return mapStations.map((st) => ({
    id: st.id,
    type: 'station',
    position: { x: st.x, y: st.y },
    draggable: false,
    selectable: true,
    connectable: true,
    data: {
      label: st.label,
      stationType: st.type,
      stationId: st.id,
    },
  }))
}

/** 工位始终按 mapStations 标准坐标排布，保留模板节点 */
function syncStationsInNodes(nodes: unknown[]): unknown[] {
  const others = nodes.filter((n) => (n as { type?: string }).type !== 'station')
  return [...buildStationNodes(), ...others]
}

function loadDraft(): WorkflowMapDraft | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as WorkflowMapDraft
  } catch {
    return null
  }
}

function emptyConstraint(): WorkflowConstraintForm {
  return {
    name: '',
    instructions: [],
  }
}

function normalizeConstraint(raw: Partial<WorkflowConstraintForm> | undefined): WorkflowConstraintForm {
  if (raw && Array.isArray(raw.instructions)) {
    return {
      name: raw.name ?? '',
      instructions: raw.instructions,
    }
  }
  return emptyConstraint()
}

function cloneCanvas(nodes: unknown[], edges: unknown[]) {
  return {
    nodes: JSON.parse(JSON.stringify(nodes)),
    edges: JSON.parse(JSON.stringify(edges)),
  }
}

function stationLabelFromNode(node: { id?: string; data?: { label?: string; stationId?: string } }) {
  if (node.data?.label) return node.data.label
  if (node.data?.stationId) {
    const st = mapStations.find((s) => s.id === node.data?.stationId)
    return st?.label ?? node.data.stationId
  }
  return node.id ?? '未知工位'
}

function actionLabelFromNode(node: { data?: { label?: string } }) {
  return node.data?.label ?? '未知动作'
}

function buildStepsFromMapGraph(nodes: unknown[], edges: unknown[]): ProcessFlowStep[] {
  const nodeList = nodes as Array<{
    id: string
    type?: string
    position?: { x: number; y: number }
    data?: Record<string, unknown>
  }>
  const edgeList = edges as Array<{ source: string; target: string }>
  const actionNodes = nodeList.filter((n) => n.type === 'action')
  if (actionNodes.length === 0) return []

  const nodeMap = new Map(nodeList.map((n) => [n.id, n]))
  const outgoing = new Map<string, string[]>()
  const incoming = new Map<string, string[]>()
  for (const edge of edgeList) {
    outgoing.set(edge.source, [...(outgoing.get(edge.source) ?? []), edge.target])
    incoming.set(edge.target, [...(incoming.get(edge.target) ?? []), edge.source])
  }

  const orderedActions = [...actionNodes].sort((a, b) => {
    const ay = a.position?.y ?? 0
    const by = b.position?.y ?? 0
    if (ay !== by) return ay - by
    return (a.position?.x ?? 0) - (b.position?.x ?? 0)
  })

  return orderedActions.map((action, index) => {
    const outTargets = (outgoing.get(action.id) ?? [])
      .map((id) => nodeMap.get(id))
      .filter((n) => n?.type === 'station')
    const inSources = (incoming.get(action.id) ?? [])
      .map((id) => nodeMap.get(id))
      .filter((n) => n?.type === 'station')

    const targetStation = outTargets[0]
    const sourceStation = inSources[0]

    let targetLabel = targetStation
      ? stationLabelFromNode(targetStation)
      : '待指定工位'

    if (sourceStation && targetStation) {
      targetLabel = `${stationLabelFromNode(sourceStation)} → ${stationLabelFromNode(targetStation)}`
    }

    return {
      id: `step-${index + 1}`,
      order: index + 1,
      action: actionLabelFromNode(action),
      target: targetLabel,
      armState: action.data?.armState === 'fold' ? '各自收臂' : '不收臂',
    }
  })
}

export const useWorkflowEditorStore = defineStore('workflowEditor', () => {
  const draft = loadDraft()

  const composeMode = ref<WorkflowComposeMode>(draft?.composeMode ?? 'map')
  const taskName = ref(draft?.taskName ?? '')
  const mapNodes = ref<unknown[]>(
    draft?.mapNodes?.length ? syncStationsInNodes(draft.mapNodes) : [],
  )
  const mapEdges = ref<unknown[]>(draft?.mapEdges ?? [])
  const constraintForm = ref<WorkflowConstraintForm>(
    normalizeConstraint(draft?.constraintForm),
  )
  const savedWorkflows = ref<SavedWorkflowTask[]>(draft?.savedWorkflows ?? [])

  const flowEditor = useFlowEditorStore()

  function persistDraft() {
    const payload: WorkflowMapDraft = {
      mapNodes: mapNodes.value,
      mapEdges: mapEdges.value,
      taskName: taskName.value,
      savedWorkflows: savedWorkflows.value,
      composeMode: composeMode.value,
      constraintForm: constraintForm.value,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }

  watch(taskName, persistDraft)
  watch(composeMode, persistDraft)
  watch(constraintForm, persistDraft, { deep: true })

  const paletteItems = computed(() => {
    return flowEditor.savedTemplates.map((tpl) => ({
      id: tpl.id,
      label: tpl.name,
      description: `模板 · ${tpl.canvas.nodes.length} 个技能步骤`,
      source: 'template' as const,
    }))
  })

  function setComposeMode(mode: WorkflowComposeMode) {
    composeMode.value = mode
  }

  function initMapStations() {
    mapNodes.value = syncStationsInNodes(mapNodes.value)
    if (!mapNodes.value.some((n) => (n as { type?: string }).type === 'station')) {
      mapNodes.value = buildStationNodes()
    }
    persistDraft()
  }

  function updateMapCanvas(nodes: unknown[], edges: unknown[]) {
    mapNodes.value = syncStationsInNodes(nodes)
    mapEdges.value = edges
    persistDraft()
  }

  function clearMapCanvas() {
    mapNodes.value = buildStationNodes()
    mapEdges.value = []
    persistDraft()
  }

  function resetConstraintForm() {
    constraintForm.value = emptyConstraint()
  }

  function removeConstraintInstructions(ids: string[]) {
    const idSet = new Set(ids)
    constraintForm.value.instructions = constraintForm.value.instructions.filter(
      (item) => !idSet.has(item.id),
    )
  }

  function clearConstraintInstructions() {
    constraintForm.value.instructions = []
  }

  function buildAutoTaskFromCurrent(): AutoTask | null {
    const name =
      composeMode.value === 'map'
        ? taskName.value.trim()
        : constraintForm.value.name.trim()

    if (!name) {
      ElMessage.warning('请输入任务名称')
      return null
    }

    const steps =
      composeMode.value === 'map'
        ? buildStepsFromMapGraph(mapNodes.value, mapEdges.value)
        : buildStepsFromInstructions(constraintForm.value.instructions)

    if (steps.length === 0) {
      ElMessage.warning(
        composeMode.value === 'map'
          ? '请拖入模板节点并连线至工位，形成任务工艺流程'
          : '请先添加至少一条搬运指令',
      )
      return null
    }

    return {
      id: `user-task-${Date.now()}`,
      processName: name.endsWith('.txt') ? name : `${name}.txt`,
      steps,
    }
  }

  function saveWorkflowToLibrary() {
    const task = buildAutoTaskFromCurrent()
    if (!task) return

    const saved: SavedWorkflowTask = {
      id: task.id,
      name: task.processName,
      mode: composeMode.value,
      canvas:
        composeMode.value === 'map'
          ? cloneCanvas(mapNodes.value, mapEdges.value)
          : undefined,
      constraint:
        composeMode.value === 'constraint'
          ? { ...constraintForm.value }
          : undefined,
      steps: task.steps,
      updatedAt: new Date().toISOString(),
    }

    savedWorkflows.value = [saved, ...savedWorkflows.value.filter((w) => w.name !== saved.name)]
    ElMessage.success(`任务「${task.processName}」已保存`)
    taskName.value = ''
    if (composeMode.value === 'constraint') {
      constraintForm.value.name = ''
    }
    persistDraft()
    return task
  }

  function loadSavedWorkflow(item: SavedWorkflowTask) {
    composeMode.value = item.mode
    taskName.value = item.name.replace(/\.txt$/, '')
    if (item.mode === 'map' && item.canvas) {
      mapNodes.value = syncStationsInNodes(
        JSON.parse(JSON.stringify(item.canvas.nodes)) as unknown[],
      )
      mapEdges.value = JSON.parse(JSON.stringify(item.canvas.edges))
    }
    if (item.mode === 'constraint' && item.constraint) {
      constraintForm.value = normalizeConstraint(item.constraint)
    }
    persistDraft()
  }

  return {
    composeMode,
    taskName,
    mapNodes,
    mapEdges,
    constraintForm,
    savedWorkflows,
    paletteItems,
    setComposeMode,
    initMapStations,
    updateMapCanvas,
    clearMapCanvas,
    resetConstraintForm,
    removeConstraintInstructions,
    clearConstraintInstructions,
    buildAutoTaskFromCurrent,
    saveWorkflowToLibrary,
    loadSavedWorkflow,
    buildStepsFromInstructions,
  }
})

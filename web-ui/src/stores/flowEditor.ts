import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { ElMessage } from 'element-plus'
import { mockBasicActions, mockSavedSkills, mockSavedTemplates } from '@/mock/flow'
import type { ComposeMode, FlowCanvasSnapshot, FlowPaletteItem, SavedFlowDefinition } from '@/types/flow'

function cloneCanvas(nodes: unknown[], edges: unknown[]): FlowCanvasSnapshot {
  return {
    nodes: JSON.parse(JSON.stringify(nodes)),
    edges: JSON.parse(JSON.stringify(edges)),
  }
}

function emptyCanvas(): FlowCanvasSnapshot {
  return { nodes: [], edges: [] }
}

export const useFlowEditorStore = defineStore('flowEditor', () => {
  const composeMode = ref<ComposeMode>('skill')
  const composeName = ref('')

  const skillCanvas = ref<FlowCanvasSnapshot>(emptyCanvas())
  const templateCanvas = ref<FlowCanvasSnapshot>(emptyCanvas())

  const savedSkills = ref<SavedFlowDefinition[]>(JSON.parse(JSON.stringify(mockSavedSkills)))
  const savedTemplates = ref<SavedFlowDefinition[]>(JSON.parse(JSON.stringify(mockSavedTemplates)))

  const basicActions = mockBasicActions

  const activeCanvas = computed(() =>
    composeMode.value === 'skill' ? skillCanvas.value : templateCanvas.value,
  )

  const paletteItems = computed((): FlowPaletteItem[] => {
    if (composeMode.value === 'skill') {
      return [...basicActions]
    }
    return savedSkills.value.map(
      (skill): FlowPaletteItem => ({
        id: skill.id,
        label: skill.name,
        kind: 'skill',
        description: `已保存技能 · ${skill.canvas.nodes.length} 个节点`,
      }),
    )
  })

  const savedList = computed(() =>
    composeMode.value === 'skill' ? savedSkills.value : savedTemplates.value,
  )

  const composeModeLabel = computed(() =>
    composeMode.value === 'skill' ? '技能' : '模板',
  )

  const paletteTitle = computed(() =>
    composeMode.value === 'skill' ? '基础动作（底层指令）' : '已保存技能',
  )

  const composeModeHint = computed(() =>
    composeMode.value === 'skill'
      ? '将机械臂 / 视觉 / AGV 等基础动作连线组合，保存为可复用技能。'
      : '将已保存技能连线组合为模板，供用户在任务编辑中选用。',
  )

  function setComposeMode(mode: ComposeMode) {
    composeMode.value = mode
    composeName.value = ''
  }

  function updateActiveCanvas(nodes: unknown[], edges: unknown[]) {
    const canvas = { nodes, edges }
    if (composeMode.value === 'skill') {
      skillCanvas.value = canvas
      return
    }
    templateCanvas.value = canvas
  }

  function clearActiveCanvas() {
    updateActiveCanvas([], [])
  }

  function saveComposition() {
    const name = composeName.value.trim()
    if (!name) {
      ElMessage.warning(`请输入${composeModeLabel.value}名称`)
      return
    }

    const { nodes, edges } = activeCanvas.value
    if (nodes.length === 0) {
      ElMessage.warning('请至少拖入一个节点并完成编排')
      return
    }

    const definition: SavedFlowDefinition = {
      id: `${composeMode.value}-${Date.now()}`,
      name,
      kind: composeMode.value,
      canvas: cloneCanvas(nodes, edges),
      updatedAt: new Date().toISOString(),
    }

    if (composeMode.value === 'skill') {
      savedSkills.value = [definition, ...savedSkills.value.filter((s) => s.name !== name)]
      ElMessage.success(`技能「${name}」已保存`)
    } else {
      savedTemplates.value = [definition, ...savedTemplates.value.filter((t) => t.name !== name)]
      ElMessage.success(`模板「${name}」已保存`)
    }

    composeName.value = ''
  }

  function loadSaved(item: SavedFlowDefinition) {
    composeName.value = item.name
    updateActiveCanvas(
      JSON.parse(JSON.stringify(item.canvas.nodes)),
      JSON.parse(JSON.stringify(item.canvas.edges)),
    )
  }

  return {
    composeMode,
    composeName,
    skillCanvas,
    templateCanvas,
    activeCanvas,
    savedSkills,
    savedTemplates,
    savedList,
    basicActions,
    paletteItems,
    composeModeLabel,
    paletteTitle,
    composeModeHint,
    setComposeMode,
    updateActiveCanvas,
    clearActiveCanvas,
    saveComposition,
    loadSaved,
  }
})

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { mockAutoTasks } from '@/mock/auto'
import type { AutoEditTab, AutoMainTab, AutoTask, TaskRunState } from '@/types/auto'

export const useAutoStore = defineStore('auto', () => {
  const tasks = ref(structuredClone(mockAutoTasks))
  const selectedTaskId = ref<string>(tasks.value[0]?.id ?? '')
  const runState = ref<TaskRunState>('idle')
  const currentStepOrder = ref(0)

  const mainTab = ref<AutoMainTab>('execute')
  const editTab = ref<AutoEditTab>('workflow')
  const simulationVisible = ref(false)

  const selectedTask = computed(() => tasks.value.find((t) => t.id === selectedTaskId.value))

  const canExecute = computed(() => runState.value === 'idle' && !!selectedTask.value)
  const canPauseResume = computed(() => runState.value === 'running' || runState.value === 'paused')
  const canCancel = computed(
    () => runState.value === 'running' || runState.value === 'paused' || runState.value === 'completed',
  )

  const pauseResumeLabel = computed(() => (runState.value === 'paused' ? '恢复' : '暂停'))

  function selectTask(taskId: string) {
    if (runState.value === 'running' || runState.value === 'paused') return
    selectedTaskId.value = taskId
    runState.value = 'idle'
    currentStepOrder.value = 0
  }

  function executeTask() {
    if (!selectedTask.value || runState.value !== 'idle') return
    runState.value = 'running'
    currentStepOrder.value = 1
  }

  function togglePauseResume() {
    if (runState.value === 'running') {
      runState.value = 'paused'
      return
    }
    if (runState.value === 'paused') {
      runState.value = 'running'
    }
  }

  function cancelTask() {
    if (runState.value === 'idle' || runState.value === 'cancelled') return
    runState.value = 'cancelled'
    currentStepOrder.value = 0
  }

  function resetRunState() {
    runState.value = 'idle'
    currentStepOrder.value = 0
  }

  function openSimulation() {
    simulationVisible.value = true
  }

  function closeSimulation() {
    simulationVisible.value = false
  }

  function addUserTask(task: AutoTask) {
    tasks.value = [task, ...tasks.value.filter((t) => t.id !== task.id)]
    selectedTaskId.value = task.id
    runState.value = 'idle'
    currentStepOrder.value = 0
  }

  function removeUserTask(taskId: string) {
    tasks.value = tasks.value.filter((task) => task.id !== taskId)
    if (selectedTaskId.value === taskId) {
      selectedTaskId.value = tasks.value[0]?.id ?? ''
      resetRunState()
    }
  }

  return {
    tasks,
    selectedTaskId,
    selectedTask,
    runState,
    currentStepOrder,
    mainTab,
    editTab,
    simulationVisible,
    canExecute,
    canPauseResume,
    canCancel,
    pauseResumeLabel,
    selectTask,
    executeTask,
    togglePauseResume,
    cancelTask,
    resetRunState,
    openSimulation,
    closeSimulation,
    addUserTask,
    removeUserTask,
  }
})

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { mockControlActions, mockManualPerception } from '@/mock/manual'
import type { ControlSubsystem, RobotCamera } from '@/types/manual'

const CAMERA_ACTION_MAP: Record<string, string> = {
  'camera-safety-top-stream': 'cam-safety-top',
  'camera-safety-left-stream': 'cam-safety-left',
  'camera-safety-right-stream': 'cam-safety-right',
}

export const useManualStore = defineStore('manual', () => {
  const perception = ref(structuredClone(mockManualPerception))
  const controlActions = ref(structuredClone(mockControlActions))

  const activeCamera = ref<RobotCamera | null>(null)
  const cameraDialogVisible = ref(false)

  const controlTabs: { key: ControlSubsystem; label: string }[] = [
    { key: 'arm', label: '机械臂' },
    { key: 'chassis', label: '移动底盘' },
    { key: 'camera', label: '相机' },
    { key: 'io', label: '传感器 (IO)' },
  ]

  const activeControlTab = ref<ControlSubsystem>('arm')

  const filteredControlActions = computed(() =>
    controlActions.value.filter((item) => item.subsystem === activeControlTab.value),
  )

  function openCameraStream(camera: RobotCamera) {
    activeCamera.value = camera
    cameraDialogVisible.value = true
  }

  function closeCameraStream() {
    cameraDialogVisible.value = false
    activeCamera.value = null
  }

  function runControlAction(actionId: string) {
    const cameraId = CAMERA_ACTION_MAP[actionId]
    if (cameraId) {
      const camera = perception.value.cameras.find((item) => item.id === cameraId)
      if (camera) {
        openCameraStream(camera)
        return
      }
    }

    const action = controlActions.value.find((item) => item.id === actionId)
    if (!action) return
    console.info('[manual] 触发控制动作:', action.label)
  }

  return {
    perception,
    controlActions,
    controlTabs,
    activeControlTab,
    filteredControlActions,
    activeCamera,
    cameraDialogVisible,
    openCameraStream,
    closeCameraStream,
    runControlAction,
  }
})

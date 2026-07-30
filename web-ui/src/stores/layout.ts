import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useLayoutStore = defineStore('layout', () => {
  const sidebarCollapsed = ref(false)
  const isMobile = ref(false)
  const deviceConnected = ref(false)
  const workMode = ref<'manual' | 'auto'>('manual')
  const activeAlarms = ref(0)

  function setMobile(value: boolean) {
    isMobile.value = value
    if (value) {
      sidebarCollapsed.value = true
    }
  }

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function toggleDeviceConnection() {
    deviceConnected.value = !deviceConnected.value
  }

  return {
    sidebarCollapsed,
    isMobile,
    deviceConnected,
    workMode,
    activeAlarms,
    setMobile,
    toggleSidebar,
    toggleDeviceConnection,
  }
})

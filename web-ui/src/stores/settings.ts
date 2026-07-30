import { computed, ref, toRaw } from 'vue'
import { defineStore } from 'pinia'
import { ElMessage } from 'element-plus'
import { mockDeviceParams } from '@/mock/deviceParams'
import type {
  DeviceParamFilters,
  DeviceParamRecord,
  SettingsTab,
  StationCategory,
} from '@/types/settings'

const STORAGE_KEY = 'robot-os-device-params'

function cloneDeviceParam(record: DeviceParamRecord): DeviceParamRecord {
  return { ...toRaw(record) }
}

function cloneDeviceParams(list: DeviceParamRecord[]): DeviceParamRecord[] {
  return list.map(cloneDeviceParam)
}

function inferCategory(name: string): StationCategory {
  if (name.includes('充电')) return 'charge'
  if (name.includes('准备')) return 'prepare'
  if (name.startsWith('料架')) return 'tube'
  if (name.startsWith('分切机')) return 'slitter'
  if (name.startsWith('成品架')) return 'rack'
  return 'other'
}

function loadParams(): DeviceParamRecord[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return cloneDeviceParams(mockDeviceParams)
  try {
    return JSON.parse(raw) as DeviceParamRecord[]
  } catch {
    return cloneDeviceParams(mockDeviceParams)
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const activeTab = ref<SettingsTab>('user-bom')
  const deviceParams = ref<DeviceParamRecord[]>(loadParams())
  const filters = ref<DeviceParamFilters>({
    keyword: '',
    category: 'all',
    area: 'all',
  })
  const editingRecord = ref<DeviceParamRecord | null>(null)
  const editDialogVisible = ref(false)

  const filteredDeviceParams = computed(() => {
    const keyword = filters.value.keyword.trim().toLowerCase()
    return deviceParams.value.filter((item) => {
      if (filters.value.category !== 'all' && inferCategory(item.name) !== filters.value.category) {
        return false
      }
      if (filters.value.area !== 'all' && item.area !== filters.value.area) {
        return false
      }
      if (!keyword) return true
      return (
        item.name.toLowerCase().includes(keyword) ||
        String(item.deviceId ?? '').includes(keyword) ||
        String(item.agvPoint ?? '').includes(keyword)
      )
    })
  })

  const hasLocalChanges = computed(() => {
    const baseline = JSON.stringify(mockDeviceParams)
    return JSON.stringify(deviceParams.value) !== baseline
  })

  function persistParams() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(deviceParams.value))
  }

  function openEdit(record: DeviceParamRecord) {
    const source = deviceParams.value.find((item) => item.id === record.id) ?? record
    editingRecord.value = cloneDeviceParam(source)
    editDialogVisible.value = true
  }

  function saveEdit(updated: DeviceParamRecord) {
    const index = deviceParams.value.findIndex((item) => item.id === updated.id)
    if (index === -1) return
    deviceParams.value[index] = cloneDeviceParam(updated)
    persistParams()
    editDialogVisible.value = false
    editingRecord.value = null
    ElMessage.success(`已保存「${updated.name}」参数`)
  }

  function resetToDefault() {
    deviceParams.value = cloneDeviceParams(mockDeviceParams)
    localStorage.removeItem(STORAGE_KEY)
    ElMessage.success('已恢复为 coord_table.csv 默认参数')
  }

  function resetFilters() {
    filters.value = { keyword: '', category: 'all', area: 'all' }
  }

  return {
    activeTab,
    deviceParams,
    filters,
    editingRecord,
    editDialogVisible,
    filteredDeviceParams,
    hasLocalChanges,
    inferCategory,
    openEdit,
    saveEdit,
    resetToDefault,
    resetFilters,
  }
})

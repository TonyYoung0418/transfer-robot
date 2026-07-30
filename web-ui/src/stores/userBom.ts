import { ref } from 'vue'
import { defineStore } from 'pinia'
import { ElMessage } from 'element-plus'
import { createDefaultUserBom } from '@/mock/userBom'
import type {
  RackStationBom,
  SecurityBomParams,
  SlitterStationBom,
  TubeStationBom,
  UserBomSection,
  UserBomSnapshot,
} from '@/types/userBom'

const STORAGE_KEY = 'robot-os-user-bom'

function loadUserBom(): UserBomSnapshot {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return createDefaultUserBom()
  try {
    return JSON.parse(raw) as UserBomSnapshot
  } catch {
    return createDefaultUserBom()
  }
}

export const useUserBomStore = defineStore('userBom', () => {
  const activeSection = ref<UserBomSection>('site')
  const bom = ref<UserBomSnapshot>(loadUserBom())

  function getSlitter(label: string) {
    return bom.value.slitter.find((item) => item.label === label)
  }

  function getTube(label: string) {
    return bom.value.tube.find((item) => item.label === label)
  }

  function getRack(label: string) {
    return bom.value.rack.find((item) => item.label === label)
  }

  function updateSlitter(label: string, patch: Partial<SlitterStationBom>) {
    const item = getSlitter(label)
    if (!item) return
    Object.assign(item, patch)
  }

  function updateTube(label: string, patch: Partial<TubeStationBom>) {
    const item = getTube(label)
    if (!item) return
    Object.assign(item, patch)
  }

  function updateRack(label: string, patch: Partial<RackStationBom>) {
    const item = getRack(label)
    if (!item) return
    Object.assign(item, patch)
  }

  function setAllTubeLengths(productLength: number) {
    bom.value.tube.forEach((item) => {
      item.productLength = productLength
    })
  }

  function setAllRackLengths(productLength: number) {
    bom.value.rack.forEach((item) => {
      item.productLength = productLength
    })
  }

  function setAllSlitterLengths(rollerLength: number) {
    bom.value.slitter.forEach((item) => {
      item.rollerLength = rollerLength
    })
  }

  function updateSecurity(patch: Partial<SecurityBomParams>) {
    Object.assign(bom.value.security, patch)
  }

  function saveBom() {
    bom.value.updatedAt = new Date().toISOString()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bom.value))
    ElMessage.success('用户参数已保存')
  }

  function resetBom() {
    bom.value = createDefaultUserBom()
    localStorage.removeItem(STORAGE_KEY)
    ElMessage.success('已恢复默认用户参数')
  }

  return {
    activeSection,
    bom,
    getSlitter,
    getTube,
    getRack,
    updateSlitter,
    updateTube,
    updateRack,
    setAllTubeLengths,
    setAllRackLengths,
    setAllSlitterLengths,
    updateSecurity,
    saveBom,
    resetBom,
  }
})

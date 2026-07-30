import { defineStore } from 'pinia'
import { ref } from 'vue'
import { dashboardSummary } from '@/mock/dashboard'
import type { DashboardSummary } from '@/types/dashboard'

export const useDashboardStore = defineStore('dashboard', () => {
  const summary = ref<DashboardSummary>({ ...dashboardSummary })

  function refresh() {
    summary.value = {
      ...summary.value,
      lastUpdateTime: new Date().toISOString(),
    }
  }

  return { summary, refresh }
})

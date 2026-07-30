import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { mockLogs } from '@/mock/logs'
import { LOG_LEVEL_LABELS } from '@/constants/labels'
import { logHasLevel, type LogEntry, type LogLevel } from '@/types/log'

function entrySearchText(log: LogEntry): string {
  const parts = [
    log.userOperation,
    log.deviceExecution,
    LOG_LEVEL_LABELS[log.functionResponse],
    LOG_LEVEL_LABELS[log.deviceStatus],
  ]
  return parts.join(' ').toLowerCase()
}

export const useLogsStore = defineStore('logs', () => {
  const logs = ref<LogEntry[]>([...mockLogs])

  const levelFilter = ref<LogLevel | ''>('')
  const keyword = ref('')
  const currentPage = ref(1)
  const pageSize = ref(10)

  const filteredLogs = computed(() => {
    return logs.value
      .filter((log) => !levelFilter.value || logHasLevel(log, levelFilter.value))
      .filter((log) => {
        if (!keyword.value.trim()) return true
        return entrySearchText(log).includes(keyword.value.trim().toLowerCase())
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  })

  const paginatedLogs = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return filteredLogs.value.slice(start, start + pageSize.value)
  })

  const stats = computed(() => ({
    total: logs.value.length,
    warning: logs.value.filter((log) => logHasLevel(log, 'warning')).length,
    error: logs.value.filter((log) => logHasLevel(log, 'error')).length,
  }))

  watch([levelFilter, keyword], () => {
    currentPage.value = 1
  })

  function resetFilters() {
    levelFilter.value = ''
    keyword.value = ''
    currentPage.value = 1
  }

  function setPageSize(size: number) {
    pageSize.value = size
    currentPage.value = 1
  }

  return {
    logs,
    levelFilter,
    keyword,
    currentPage,
    pageSize,
    filteredLogs,
    paginatedLogs,
    stats,
    resetFilters,
    setPageSize,
  }
})

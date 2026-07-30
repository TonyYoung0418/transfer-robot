<script setup lang="ts">
import type { LogLevel } from '@/types/log'
import { LOG_LEVEL_LABELS } from '@/constants/labels'

defineProps<{
  level: LogLevel
}>()

const levelTypeMap: Record<LogLevel, 'success' | 'warning' | 'danger'> = {
  normal: 'success',
  warning: 'warning',
  error: 'danger',
}
</script>

<template>
  <el-tag :type="levelTypeMap[level]" effect="light" size="small" round>
    {{ LOG_LEVEL_LABELS[level] }}
  </el-tag>
</template>

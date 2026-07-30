<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  label: string
  unit: string
  color: string
  data: number[]
}>()

const latest = computed(() => props.data[props.data.length - 1] ?? 0)

const polyline = computed(() => {
  const width = 220
  const height = 56
  const values = props.data
  if (values.length === 0) return ''

  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1

  return values
    .map((value, index) => {
      const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width
      const y = height - ((value - min) / range) * (height - 10) - 5
      return `${x},${y}`
    })
    .join(' ')
})
</script>

<template>
  <div class="telemetry-chart">
    <div class="telemetry-chart__head">
      <span class="telemetry-chart__label">{{ label }}</span>
      <span class="telemetry-chart__value" :style="{ color }">
        {{ latest.toFixed(1) }}<small>{{ unit }}</small>
      </span>
    </div>
    <svg class="telemetry-chart__svg" viewBox="0 0 220 56" preserveAspectRatio="none">
      <polyline
        :points="polyline"
        fill="none"
        :stroke="color"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    </svg>
  </div>
</template>

<style scoped>
.telemetry-chart {
  padding: 10px 12px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fafafa;
}

.telemetry-chart__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.telemetry-chart__label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
}

.telemetry-chart__value {
  font-size: 14px;
  font-weight: 600;
}

.telemetry-chart__value small {
  margin-left: 2px;
  font-size: 11px;
  font-weight: 400;
  color: var(--text-secondary);
}

.telemetry-chart__svg {
  display: block;
  width: 100%;
  height: 56px;
}
</style>

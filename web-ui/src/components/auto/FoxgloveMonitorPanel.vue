<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import FoxgloveViewport from '@/components/auto/FoxgloveViewport.vue'
import SimulationParamsForm from '@/components/auto/SimulationParamsForm.vue'
import TelemetryHistoryChart from '@/components/auto/TelemetryHistoryChart.vue'
import { appendTelemetryPoint, createInitialTelemetry } from '@/mock/telemetry'
import { useAutoStore } from '@/stores/auto'
import type { SimulationParams } from '@/types/telemetry'

const autoStore = useAutoStore()

const telemetrySeries = ref(createInitialTelemetry())
const simulationParams = ref<SimulationParams>({
  playbackSpeed: 1,
  collisionEnabled: true,
  agvMaxSpeed: 1.2,
  armSafetyGap: 50,
  refreshRate: 30,
})

let timer: ReturnType<typeof setInterval> | null = null

function startPolling() {
  stopPolling()
  timer = setInterval(() => {
    if (autoStore.runState === 'running') {
      telemetrySeries.value = appendTelemetryPoint(telemetrySeries.value)
    }
  }, 1200)
}

function stopPolling() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

watch(
  () => autoStore.runState,
  (state) => {
    if (state === 'running') startPolling()
    else stopPolling()
  },
  { immediate: true },
)

onBeforeUnmount(stopPolling)
</script>

<template>
  <div class="foxglove-monitor">
    <FoxgloveViewport
      tall
      title="Foxglove 全屏视图"
      subtitle="全屏 3D 场景与实时遥测数据，接入后占满此区域"
    />

    <section class="foxglove-monitor__section">
      <div class="foxglove-monitor__section-head">
        <h4>多维数据变化</h4>
        <span class="foxglove-monitor__section-hint">历史曲线 · 任务执行时自动刷新</span>
      </div>
      <div class="foxglove-monitor__charts">
        <TelemetryHistoryChart
          v-for="series in telemetrySeries"
          :key="series.key"
          :label="series.label"
          :unit="series.unit"
          :color="series.color"
          :data="series.data"
        />
      </div>
    </section>

    <section class="foxglove-monitor__section">
      <SimulationParamsForm v-model="simulationParams" />
    </section>
  </div>
</template>

<style scoped>
.foxglove-monitor {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  min-height: 0;
}

.foxglove-monitor :deep(.foxglove-viewport.tall) {
  flex: 1;
  min-height: min(68vh, 720px);
  flex-shrink: 0;
}

.foxglove-monitor__section {
  flex-shrink: 0;
}

.foxglove-monitor__section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.foxglove-monitor__section-head h4 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.foxglove-monitor__section-hint {
  font-size: 11px;
  color: var(--text-secondary);
}

.foxglove-monitor__charts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 992px) {
  .foxglove-monitor__charts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

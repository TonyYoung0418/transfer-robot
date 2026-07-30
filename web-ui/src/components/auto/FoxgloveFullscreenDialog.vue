<script setup lang="ts">
import FoxgloveMonitorPanel from '@/components/auto/FoxgloveMonitorPanel.vue'
import { useAutoStore } from '@/stores/auto'

const autoStore = useAutoStore()
</script>

<template>
  <el-dialog
    v-model="autoStore.simulationVisible"
    title="3D 可视化 · Foxglove"
    fullscreen
    destroy-on-close
    class="foxglove-fullscreen-dialog"
    @close="autoStore.closeSimulation"
  >
    <FoxgloveMonitorPanel />
    <template #footer>
      <el-button @click="autoStore.closeSimulation">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
:deep(.foxglove-fullscreen-dialog .el-dialog__body) {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120px);
  padding: 0 16px 16px;
  overflow: auto;
}

:deep(.foxglove-fullscreen-dialog .foxglove-monitor) {
  flex: 1;
  min-height: 0;
}
</style>

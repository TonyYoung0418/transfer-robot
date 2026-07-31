<script setup lang="ts">
import { EditPen, VideoPlay } from '@element-plus/icons-vue'
import AutoExecutePanel from '@/components/auto/AutoExecutePanel.vue'
import SchedulerDemoPanel from '@/components/auto/SchedulerDemoPanel.vue'
import SchedulerOperationsPanel from '@/components/auto/SchedulerOperationsPanel.vue'
import AutoEditPanel from '@/components/auto/AutoEditPanel.vue'
import FoxgloveFullscreenDialog from '@/components/auto/FoxgloveFullscreenDialog.vue'
import { useAutoStore } from '@/stores/auto'

const autoStore = useAutoStore()
</script>

<template>
  <div class="auto-view">
    <div class="main-tabs page-card">
      <button
        class="main-tab"
        :class="{ active: autoStore.mainTab === 'execute' }"
        @click="autoStore.mainTab = 'execute'"
      >
        <el-icon><VideoPlay /></el-icon>
        执行
      </button>
      <button
        class="main-tab"
        :class="{ active: autoStore.mainTab === 'edit' }"
        @click="autoStore.mainTab = 'edit'"
      >
        <el-icon><EditPen /></el-icon>
        编辑
      </button>
    </div>

    <template v-if="autoStore.mainTab === 'execute'">
      <SchedulerOperationsPanel class="auto-view__panel" />
      <SchedulerDemoPanel class="auto-view__panel" />
      <AutoExecutePanel class="auto-view__panel" />
    </template>
    <AutoEditPanel v-else class="auto-view__panel" />

    <FoxgloveFullscreenDialog />
  </div>
</template>

<style scoped>
.auto-view {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
  min-height: min-content;
}

.auto-view__panel {
  flex-shrink: 0;
}

.main-tabs {
  flex-shrink: 0;
  display: flex;
  gap: 8px;
  padding: 8px;
}

.main-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  background: transparent;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-regular);
  cursor: pointer;
  transition: all 0.2s;
}

.main-tab:hover {
  color: var(--primary-color);
  background: #f5f9ff;
}

.main-tab.active {
  color: #fff;
  background: var(--primary-color);
}
</style>

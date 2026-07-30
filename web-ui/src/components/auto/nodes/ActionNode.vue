<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'

defineProps<{
  data: {
    label: string
    paletteId?: string
    source?: string
  }
}>()
</script>

<template>
  <div class="action-node">
    <Handle type="target" :position="Position.Top" class="action-node__handle" />
    <div class="action-node__body">
      <span class="action-node__label">{{ data.label }}</span>
      <small v-if="data.source === 'template'" class="action-node__tag">模板</small>
    </div>
    <Handle type="source" :position="Position.Bottom" class="action-node__handle" />
  </div>
</template>

<style scoped>
.action-node {
  pointer-events: all;
}

.action-node__body {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: 2px solid #67c23a;
  border-radius: 8px;
  background: #f0f9eb;
  box-shadow: 0 2px 8px rgba(103, 194, 58, 0.15);
  cursor: grab;
}

.action-node__label {
  font-size: 12px;
  font-weight: 600;
  color: #303133;
  white-space: nowrap;
}

.action-node__tag {
  padding: 1px 6px;
  border-radius: 4px;
  background: #e1f3d8;
  font-size: 10px;
  color: #67c23a;
}

.action-node__handle {
  width: 8px;
  height: 8px;
  background: #67c23a;
  border: 2px solid #fff;
}
</style>

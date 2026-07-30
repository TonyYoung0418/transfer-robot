<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import type { StationType } from '@/types/workflow'

defineProps<{
  data: {
    label: string
    stationType: StationType
  }
}>()

const typeClass: Record<StationType, string> = {
  slitter: 'station-node--slitter',
  rack: 'station-node--rack',
  tube: 'station-node--tube',
}
</script>

<template>
  <div class="station-node" :class="typeClass[data.stationType]">
    <Handle type="target" :position="Position.Top" class="station-node__handle" />
    <Handle type="source" :position="Position.Bottom" class="station-node__handle" />
    <span class="station-node__label">{{ data.label }}</span>
  </div>
</template>

<style scoped>
.station-node {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  padding: 2px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  color: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
  pointer-events: all;
}

.station-node--slitter {
  background: #409eff;
  border: 2px solid #79bbff;
}

.station-node--rack {
  width: 28px;
  height: 28px;
  min-width: 28px;
  padding: 0;
  border-radius: 50%;
  background: #e6a23c;
  border: 2px solid #f3d19e;
}

.station-node--tube {
  min-width: 42px;
  background: #13c2c2;
  border: 2px solid #5cdbd3;
}

.station-node__label {
  line-height: 1.2;
  white-space: nowrap;
}

.station-node__handle {
  width: 6px;
  height: 6px;
  opacity: 0;
}
</style>

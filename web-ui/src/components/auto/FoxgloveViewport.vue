<script setup lang="ts">
import { Monitor } from '@element-plus/icons-vue'

withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    compact?: boolean
    tall?: boolean
  }>(),
  {
    title: 'Foxglove',
    subtitle: '3D 可视化与实时数据接入占位，待对接',
    compact: false,
    tall: false,
  },
)
</script>

<template>
  <div class="foxglove-viewport" :class="{ compact, tall }">
    <el-icon :size="compact ? 36 : 48" color="#4a5568"><Monitor /></el-icon>
    <p class="foxglove-viewport__title">{{ title }}</p>
    <span class="foxglove-viewport__subtitle">{{ subtitle }}</span>
  </div>
</template>

<style scoped>
.foxglove-viewport {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  min-height: 320px;
  border-radius: 8px;
  background: #1a2332;
  color: #8b95a5;
  text-align: center;
  padding: 24px;
  box-sizing: border-box;
}

.foxglove-viewport.compact {
  min-height: 240px;
  padding: 16px;
}

.foxglove-viewport.tall {
  min-height: 420px;
}

.foxglove-viewport__title {
  margin: 8px 0 0;
  font-size: 15px;
  color: #c0c4cc;
}

.foxglove-viewport__subtitle {
  font-size: 13px;
  line-height: 1.5;
  max-width: 360px;
}
</style>

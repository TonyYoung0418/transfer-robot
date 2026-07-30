<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Tools } from '@element-plus/icons-vue'

const route = useRoute()
const placeholderText = computed(() => (route.meta.placeholder as string) ?? '模块开发中…')
</script>

<template>
  <div class="placeholder page-card">
    <el-icon :size="48" color="#c0c4cc"><Tools /></el-icon>
    <h3>{{ route.meta.title }}</h3>
    <p>{{ placeholderText }}</p>
  </div>
</template>

<style scoped>
.placeholder {
  min-height: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-secondary);
}

.placeholder h3 {
  margin: 0;
  color: var(--text-primary);
  font-size: 18px;
}
</style>

<script setup lang="ts">
import { ACTION_HIERARCHY } from '@/constants/auto'

defineProps<{
  /** 当前编辑所处层级，用于高亮 */
  highlightKeys: Array<(typeof ACTION_HIERARCHY)[number]['key']>
}>()
</script>

<template>
  <div class="action-hierarchy">
    <template v-for="(item, index) in ACTION_HIERARCHY" :key="item.key">
      <div class="action-hierarchy__step" :class="{ active: highlightKeys.includes(item.key) }">
        <span class="action-hierarchy__label">{{ item.label }}</span>
        <span class="action-hierarchy__desc">{{ item.desc }}</span>
      </div>
      <span v-if="index < ACTION_HIERARCHY.length - 1" class="action-hierarchy__arrow">→</span>
    </template>
  </div>
</template>

<style scoped>
.action-hierarchy {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 6px 4px;
  padding: 12px 14px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: #fafafa;
}

.action-hierarchy__step {
  flex: 1;
  min-width: 120px;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.action-hierarchy__step.active {
  border-color: #b3d8ff;
  background: #ecf5ff;
}

.action-hierarchy__label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.action-hierarchy__step.active .action-hierarchy__label {
  color: var(--primary-color);
}

.action-hierarchy__desc {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--text-secondary);
}

.action-hierarchy__arrow {
  align-self: center;
  padding: 0 2px;
  font-size: 14px;
  color: #c0c4cc;
}

@media (max-width: 768px) {
  .action-hierarchy__arrow {
    display: none;
  }
}
</style>

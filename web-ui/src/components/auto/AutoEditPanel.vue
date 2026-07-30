<script setup lang="ts">
import { computed, watch } from 'vue'
import { FullScreen, Tools, Document } from '@element-plus/icons-vue'
import AutoEditHierarchy from '@/components/auto/AutoEditHierarchy.vue'
import SkillFlowEditor from '@/components/auto/SkillFlowEditor.vue'
import WorkflowEditor from '@/components/auto/WorkflowEditor.vue'
import { useAuthStore } from '@/stores/auth'
import { useAutoStore } from '@/stores/auto'

const autoStore = useAutoStore()
const authStore = useAuthStore()

const isAdmin = computed(() => authStore.user?.role === 'admin')

watch(
  isAdmin,
  (admin) => {
    if (!admin && autoStore.editTab === 'skill') {
      autoStore.editTab = 'workflow'
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="edit-panel">
    <AutoEditHierarchy
      class="edit-panel__hierarchy page-card"
      :highlight-keys="autoStore.editTab === 'workflow' ? ['template', 'task'] : ['basic', 'skill', 'template']"
    />

    <div class="edit-toolbar page-card">
      <div class="edit-tabs">
        <button
          class="edit-tab"
          :class="{ active: autoStore.editTab === 'workflow' }"
          @click="autoStore.editTab = 'workflow'"
        >
          <el-icon><Document /></el-icon>
          <span class="edit-tab__text">
            <strong>任务（工艺流）</strong>
            <small>用户级编辑</small>
          </span>
        </button>
        <button
          v-if="isAdmin"
          class="edit-tab"
          :class="{ active: autoStore.editTab === 'skill' }"
          @click="autoStore.editTab = 'skill'"
        >
          <el-icon><Tools /></el-icon>
          <span class="edit-tab__text">
            <strong>技能 · 模板</strong>
            <small>开发者级</small>
          </span>
        </button>
      </div>
      <el-button type="primary" plain :icon="FullScreen" @click="autoStore.openSimulation">
        仿真 Foxglove
      </el-button>
    </div>

    <div v-if="autoStore.editTab === 'workflow'" class="page-card edit-content edit-content--flow">
      <header class="edit-content__header edit-content__header--compact">
        <div>
          <h3>任务（工艺流）</h3>
          <p class="edit-content__summary">
            用户通过组合<strong>模板</strong>、目标点位与时序，自定义生成<strong>任务</strong>；或由调度系统根据约束与现场情况实时生成。
          </p>
        </div>
        <el-tag size="small" type="primary" effect="plain">用户级</el-tag>
      </header>
      <WorkflowEditor class="edit-content__flow" />
    </div>

    <div v-else-if="isAdmin" class="page-card edit-content edit-content--flow">
      <header class="edit-content__header">
        <div>
          <h3>技能 · 模板</h3>
          <p class="edit-content__summary">
            <strong>基础动作 → 技能 → 模板</strong>。模板是用户组任务的积木单元。
          </p>
        </div>
        <el-tag size="small" type="warning" effect="plain">开发者级</el-tag>
      </header>
      <SkillFlowEditor class="edit-content__flow" />
    </div>
  </div>
</template>

<style scoped>
.edit-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.edit-panel__hierarchy {
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: transparent;
}

.edit-toolbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 16px;
}

.edit-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.edit-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
  color: var(--text-regular);
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}

.edit-tab:hover {
  color: var(--primary-color);
  border-color: #b3d8ff;
}

.edit-tab.active {
  color: var(--primary-color);
  border-color: var(--primary-color);
  background: #ecf5ff;
}

.edit-tab__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.edit-tab__text strong {
  font-size: 13px;
  font-weight: 600;
}

.edit-tab__text small {
  font-size: 11px;
  color: var(--text-secondary);
  font-weight: 400;
}

.edit-tab.active .edit-tab__text small {
  color: var(--primary-color);
  opacity: 0.85;
}

.edit-content {
  padding: 16px;
}

.edit-content--flow {
  display: flex;
  flex-direction: column;
  padding: 16px;
}

.edit-content__flow {
  display: flex;
  flex-direction: column;
}

.edit-content__header {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.edit-content__header--compact {
  margin-bottom: 8px;
}

.edit-content__header h3 {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.edit-content__summary {
  margin: 0;
  max-width: 720px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--text-secondary);
}
</style>

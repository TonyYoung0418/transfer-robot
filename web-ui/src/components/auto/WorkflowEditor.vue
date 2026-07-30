<script setup lang="ts">
import { Connection, MapLocation } from '@element-plus/icons-vue'
import WorkflowConstraintEditor from '@/components/auto/WorkflowConstraintEditor.vue'
import WorkflowMapEditor from '@/components/auto/WorkflowMapEditor.vue'
import { USER_TASK_EDIT_FORMS } from '@/constants/auto'
import { useWorkflowEditorStore } from '@/stores/workflowEditor'

const workflowStore = useWorkflowEditorStore()

const activeForm = USER_TASK_EDIT_FORMS.find((f) => f.key === workflowStore.composeMode)
</script>

<template>
  <div class="workflow-editor">
    <div class="workflow-editor__forms">
      <button
        v-for="form in USER_TASK_EDIT_FORMS"
        :key="form.key"
        class="form-btn"
        :class="{ active: workflowStore.composeMode === form.key }"
        @click="workflowStore.setComposeMode(form.key as 'map' | 'constraint')"
      >
        <el-icon>
          <MapLocation v-if="form.key === 'map'" />
          <Connection v-else />
        </el-icon>
        <span class="form-btn__text">
          <strong>{{ form.label }}</strong>
          <small>{{ form.desc }}</small>
        </span>
      </button>
    </div>

    <p v-if="activeForm" class="workflow-editor__hint">
      <template v-if="workflowStore.composeMode === 'map'">
        示例：选用「卸料双卷」「卸料单卷」等模板，在地图上连线至分切机 / 成品架工位，组成搬运 5 卷等任务。
      </template>
      <template v-else>
        示例：先添加上料（双卷）K1-1→12A1、K1-2→12A2，再添加卸料（双卷）12A1→1-1、12A2→1-2，保存后生成完整搬运流程。
      </template>
    </p>

    <WorkflowMapEditor v-if="workflowStore.composeMode === 'map'" class="workflow-editor__content" />
    <WorkflowConstraintEditor v-else class="workflow-editor__content" />
  </div>
</template>

<style scoped>
.workflow-editor {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 10px;
}

.workflow-editor__forms {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.form-btn {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s;
}

.form-btn:hover {
  border-color: #b3d8ff;
}

.form-btn.active {
  border-color: var(--primary-color);
  background: #ecf5ff;
}

.form-btn__text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-btn__text strong {
  font-size: 13px;
  color: var(--text-primary);
}

.form-btn.active .form-btn__text strong {
  color: var(--primary-color);
}

.form-btn__text small {
  font-size: 11px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.workflow-editor__hint {
  flex-shrink: 0;
  margin: 0;
  padding: 8px 12px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
  border-left: 3px solid #409eff;
  background: #f5f9ff;
  border-radius: 0 6px 6px 0;
}

.workflow-editor__content {
  flex-shrink: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

@media (max-width: 768px) {
  .workflow-editor__forms {
    grid-template-columns: 1fr;
  }
}
</style>

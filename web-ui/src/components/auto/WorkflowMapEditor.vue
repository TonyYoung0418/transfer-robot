<script setup lang="ts">
import { Delete, DocumentCopy } from '@element-plus/icons-vue'
import type { Edge, Node } from '@vue-flow/core'
import { onMounted } from 'vue'
import WorkflowMapCanvas from '@/components/auto/WorkflowMapCanvas.vue'
import { MAP_HEIGHT } from '@/mock/workflowMap'
import { useAutoStore } from '@/stores/auto'
import { useWorkflowEditorStore } from '@/stores/workflowEditor'

const workflowStore = useWorkflowEditorStore()
const autoStore = useAutoStore()
const mapBodyHeightPx = `${MAP_HEIGHT}px`

onMounted(() => {
  workflowStore.initMapStations()
})

function onDragStart(
  event: DragEvent,
  item: { id: string; label: string; source: string },
) {
  if (!event.dataTransfer) return
  event.dataTransfer.setData(
    'application/workflow-action',
    JSON.stringify({ id: item.id, label: item.label, source: item.source }),
  )
  event.dataTransfer.effectAllowed = 'move'
}

function onNodesUpdate(nodes: Node[]) {
  workflowStore.updateMapCanvas(nodes, workflowStore.mapEdges as Edge[])
}

function onEdgesUpdate(edges: Edge[]) {
  workflowStore.updateMapCanvas(workflowStore.mapNodes as Node[], edges)
}

function saveAndPublish() {
  const task = workflowStore.saveWorkflowToLibrary()
  if (task) {
    autoStore.addUserTask(task)
  }
}
</script>

<template>
  <div class="workflow-map-editor">
    <div class="workflow-map-editor__toolbar">
      <el-input
        v-model="workflowStore.taskName"
        placeholder="输入任务名称"
        class="workflow-map-editor__name"
        clearable
      />
      <el-button type="primary" @click="saveAndPublish">保存并加入执行列表</el-button>
      <el-button :icon="Delete" @click="workflowStore.clearMapCanvas">清空编排</el-button>
      <div class="workflow-map-editor__legend">
        <span class="legend-item legend-item--slitter">分切机</span>
        <span class="legend-item legend-item--rack">成品架</span>
        <span class="legend-item legend-item--tube">空滚架</span>
      </div>
    </div>

    <p class="workflow-map-editor__desc">
      先用连线工具连接两个工位，再将<strong>模板</strong>拖到连线上，自动插入为「工位 → 模板 → 工位」流程。
    </p>

    <div class="workflow-map-editor__body">
      <aside class="palette">
        <div class="palette__title">模板（任务积木）</div>
        <div v-if="workflowStore.paletteItems.length === 0" class="palette__empty">
          暂无可用模板。请先在「技能 · 模板 → 模板编排」中保存模板。
        </div>
        <div
          v-for="item in workflowStore.paletteItems"
          :key="item.id"
          class="palette-item palette-item--template"
          draggable="true"
          @dragstart="onDragStart($event, item)"
        >
          <span class="palette-item__label">{{ item.label }}</span>
          <span v-if="item.description" class="palette-item__desc">{{ item.description }}</span>
        </div>

        <div v-if="workflowStore.savedWorkflows.length" class="saved-list">
          <div class="palette__title saved-list__title">已保存任务</div>
          <button
            v-for="item in workflowStore.savedWorkflows.filter((w) => w.mode === 'map')"
            :key="item.id"
            class="saved-item"
            @click="workflowStore.loadSavedWorkflow(item)"
          >
            <el-icon><DocumentCopy /></el-icon>
            <span>{{ item.name }}</span>
            <small>{{ item.steps.length }} 步</small>
          </button>
        </div>
      </aside>

      <div class="canvas-wrap">
        <WorkflowMapCanvas
          :nodes="(workflowStore.mapNodes as Node[])"
          :edges="(workflowStore.mapEdges as Edge[])"
          @update:nodes="onNodesUpdate"
          @update:edges="onEdgesUpdate"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.workflow-map-editor {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.workflow-map-editor__toolbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 10px 14px;
  border-bottom: 1px solid var(--card-border);
  background: #fafafa;
}

.workflow-map-editor__legend {
  display: flex;
  gap: 10px;
  margin-left: auto;
}

.workflow-map-editor__name {
  width: 200px;
}

.workflow-map-editor__desc {
  flex-shrink: 0;
  margin: 0;
  padding: 6px 14px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--text-secondary);
  border-bottom: 1px solid #f0f2f5;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}

.legend-item::before {
  content: '';
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.legend-item--slitter::before {
  background: #409eff;
}

.legend-item--rack::before {
  background: #e6a23c;
}

.legend-item--tube::before {
  background: #13c2c2;
}

.workflow-map-editor__body {
  display: flex;
  flex-shrink: 0;
  height: v-bind(mapBodyHeightPx);
  min-height: v-bind(mapBodyHeightPx);
  overflow: hidden;
}

.palette {
  width: 200px;
  flex-shrink: 0;
  padding: 12px;
  border-right: 1px solid var(--card-border);
  background: #fafafa;
  overflow-y: auto;
  min-height: 0;
}

.palette__title {
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.palette-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px;
  margin-bottom: 8px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  cursor: grab;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.palette-item--template {
  border-color: #c2e7b0;
  background: #f0f9eb;
}

.palette-item--template:hover {
  border-color: #67c23a;
  box-shadow: 0 2px 6px rgba(103, 194, 58, 0.12);
}

.palette-item:active {
  cursor: grabbing;
}

.palette-item__label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.palette-item__desc {
  font-size: 11px;
  line-height: 1.4;
  color: var(--text-secondary);
}

.saved-list {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px dashed #e4e7ed;
}

.saved-list__title {
  margin-bottom: 8px;
}

.saved-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 8px 10px;
  margin-bottom: 6px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fff;
  font-size: 12px;
  color: var(--text-regular);
  cursor: pointer;
  text-align: left;
}

.saved-item:hover {
  border-color: #b3d8ff;
  color: var(--primary-color);
}

.saved-item small {
  margin-left: auto;
  color: var(--text-secondary);
}

.canvas-wrap {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>

<script setup lang="ts">
import { Delete, DocumentCopy } from '@element-plus/icons-vue'
import type { Edge, Node } from '@vue-flow/core'
import SkillFlowCanvas from '@/components/auto/SkillFlowCanvas.vue'
import { useFlowEditorStore } from '@/stores/flowEditor'
import type { ComposeMode } from '@/types/flow'

const flowStore = useFlowEditorStore()

function onDragStart(event: DragEvent, item: { id: string; label: string; kind: string }) {
  if (!event.dataTransfer) return
  event.dataTransfer.setData(
    'application/vueflow',
    JSON.stringify({ id: item.id, label: item.label, kind: item.kind }),
  )
  event.dataTransfer.effectAllowed = 'move'
}

function switchMode(mode: ComposeMode) {
  flowStore.setComposeMode(mode)
}

function onNodesUpdate(nodes: Node[]) {
  flowStore.updateActiveCanvas(nodes, flowStore.activeCanvas.edges)
}

function onEdgesUpdate(edges: Edge[]) {
  flowStore.updateActiveCanvas(flowStore.activeCanvas.nodes, edges)
}
</script>

<template>
  <div class="skill-flow-editor">
    <div class="skill-flow-editor__toolbar">
      <div class="mode-switch">
        <button
          class="mode-btn"
          :class="{ active: flowStore.composeMode === 'skill' }"
          @click="switchMode('skill')"
        >
          技能编排
        </button>
        <button
          class="mode-btn"
          :class="{ active: flowStore.composeMode === 'template' }"
          @click="switchMode('template')"
        >
          模板编排
        </button>
      </div>

      <div class="save-bar">
        <el-input
          v-model="flowStore.composeName"
          :placeholder="`输入${flowStore.composeModeLabel}名称`"
          class="save-bar__input"
          clearable
        />
        <el-button type="primary" @click="flowStore.saveComposition">保存</el-button>
        <el-button :icon="Delete" @click="flowStore.clearActiveCanvas">清空画布</el-button>
      </div>
    </div>

    <p class="skill-flow-editor__desc">
      {{ flowStore.composeModeHint }}
    </p>

    <div class="skill-flow-editor__body">
      <aside class="palette">
        <div class="palette__title">{{ flowStore.paletteTitle }}</div>
        <div v-if="flowStore.paletteItems.length === 0" class="palette__empty">
          暂无已保存技能，请先在「编排技能」中保存技能。
        </div>
        <div
          v-for="item in flowStore.paletteItems"
          :key="item.id"
          class="palette-item"
          draggable="true"
          @dragstart="onDragStart($event, item)"
        >
          <span class="palette-item__label">{{ item.label }}</span>
          <span v-if="item.description" class="palette-item__desc">{{ item.description }}</span>
        </div>

        <div v-if="flowStore.savedList.length > 0" class="saved-list">
          <div class="palette__title saved-list__title">已保存{{ flowStore.composeModeLabel }}</div>
          <button
            v-for="item in flowStore.savedList"
            :key="item.id"
            class="saved-item"
            @click="flowStore.loadSaved(item)"
          >
            <el-icon><DocumentCopy /></el-icon>
            <span>{{ item.name }}</span>
            <small>{{ item.canvas.nodes.length }} 节点</small>
          </button>
        </div>
      </aside>

      <div class="canvas-wrap">
        <SkillFlowCanvas
          :nodes="(flowStore.activeCanvas.nodes as Node[])"
          :edges="(flowStore.activeCanvas.edges as Edge[])"
          @update:nodes="onNodesUpdate"
          @update:edges="onEdgesUpdate"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.skill-flow-editor {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.skill-flow-editor__toolbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 14px;
  border-bottom: 1px solid var(--card-border);
  background: #fafafa;
}

.mode-switch {
  display: flex;
  gap: 8px;
}

.mode-btn {
  padding: 6px 14px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  color: var(--text-regular);
  cursor: pointer;
  transition: all 0.2s;
}

.mode-btn:hover {
  color: var(--primary-color);
  border-color: #b3d8ff;
}

.mode-btn.active {
  color: #fff;
  background: var(--primary-color);
  border-color: var(--primary-color);
}

.save-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.save-bar__input {
  width: 200px;
}

.skill-flow-editor__desc {
  flex-shrink: 0;
  margin: 0;
  padding: 10px 14px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
  border-bottom: 1px solid #f0f2f5;
}

.skill-flow-editor__body {
  display: flex;
  flex: 1;
  min-height: 0;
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

.palette__empty {
  padding: 12px 8px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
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

.palette-item:hover {
  border-color: var(--primary-color);
  box-shadow: 0 2px 6px rgba(64, 158, 255, 0.12);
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
  transition: all 0.2s;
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
  min-height: 0;
  display: flex;
  flex-direction: column;
}

@media (max-width: 768px) {
  .skill-flow-editor__body {
    flex-direction: column;
  }

  .palette {
    width: 100%;
    max-height: 200px;
    border-right: none;
    border-bottom: 1px solid var(--card-border);
  }
}
</style>

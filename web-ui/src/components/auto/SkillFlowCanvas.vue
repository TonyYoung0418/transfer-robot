<script setup lang="ts">
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import type { Edge, Node } from '@vue-flow/core'
import type { FlowNodeKind } from '@/types/flow'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'

const props = defineProps<{
  nodes: Node[]
  edges: Edge[]
}>()

const emit = defineEmits<{
  'update:nodes': [nodes: Node[]]
  'update:edges': [edges: Edge[]]
}>()

const { screenToFlowCoordinate, onConnect } = useVueFlow()

onConnect((connection) => {
  const newEdge: Edge = {
    ...connection,
    id: `e-${connection.source}-${connection.target}-${Date.now()}`,
  }
  emit('update:edges', [...props.edges, newEdge])
})

function nodeStyle(kind: FlowNodeKind) {
  if (kind === 'skill') {
    return {
      border: '2px solid #409eff',
      borderRadius: '8px',
      background: '#ecf5ff',
      padding: '8px 12px',
      fontSize: '13px',
    }
  }
  if (kind === 'template') {
    return {
      border: '2px dashed #67c23a',
      borderRadius: '8px',
      background: '#f0f9eb',
      padding: '8px 12px',
      fontSize: '13px',
    }
  }
  return {
    border: '1px solid #dcdfe6',
    borderRadius: '8px',
    background: '#fff',
    padding: '8px 12px',
    fontSize: '13px',
  }
}

function onDragOver(event: DragEvent) {
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
}

function onDrop(event: DragEvent) {
  event.preventDefault()
  const raw = event.dataTransfer?.getData('application/vueflow')
  if (!raw) return

  const item = JSON.parse(raw) as {
    id: string
    label: string
    kind: FlowNodeKind
  }

  const position = screenToFlowCoordinate({
    x: event.clientX,
    y: event.clientY,
  })
  const newNode: Node = {
    id: `node-${item.kind}-${Date.now()}`,
    position,
    data: { label: item.label, nodeKind: item.kind, paletteId: item.id },
    label: item.label,
    style: nodeStyle(item.kind),
  }

  emit('update:nodes', [...props.nodes, newNode])
}
</script>

<template>
  <div class="skill-flow-canvas-host">
    <VueFlow
      :nodes="nodes"
      :edges="edges"
      class="skill-flow-canvas"
      :default-viewport="{ zoom: 1, x: 0, y: 0 }"
      @update:nodes="emit('update:nodes', $event)"
      @update:edges="emit('update:edges', $event)"
      @dragover="onDragOver"
      @drop="onDrop"
    >
      <Background pattern-color="#e4e7ed" :gap="16" />
      <Controls />
    </VueFlow>
  </div>
</template>

<style scoped>
.skill-flow-canvas-host {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
}

.skill-flow-canvas,
.skill-flow-canvas-host :deep(.vue-flow) {
  width: 100%;
  height: 100%;
}
</style>

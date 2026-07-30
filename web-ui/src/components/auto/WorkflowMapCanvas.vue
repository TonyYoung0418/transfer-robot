<script setup lang="ts">
import { computed, markRaw, ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import type { Edge, Node } from '@vue-flow/core'
import ActionNode from '@/components/auto/nodes/ActionNode.vue'
import StationNode from '@/components/auto/nodes/StationNode.vue'
import {
  edgeMidpoint,
  findNearestStationEdge,
} from '@/utils/mapEdgeHit'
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

const nodeTypes = {
  station: markRaw(StationNode),
  action: markRaw(ActionNode),
} as import('@vue-flow/core').NodeTypesObject

const { screenToFlowCoordinate, onConnect } = useVueFlow()
const hoverEdgeId = ref<string | null>(null)

onConnect((connection) => {
  const newEdge: Edge = {
    ...connection,
    id: `we-${connection.source}-${connection.target}-${Date.now()}`,
    animated: true,
    style: { stroke: '#67c23a', strokeWidth: 2 },
  }
  emit('update:edges', [...props.edges, newEdge])
})

function edgeStyle(edge: Edge): Edge['style'] {
  const base = { stroke: '#67c23a', strokeWidth: 2 }
  if (edge.id === hoverEdgeId.value) {
    return { ...base, stroke: '#409eff', strokeWidth: 3 }
  }
  return base
}

function createWorkflowEdge(source: string, target: string): Edge {
  return {
    id: `we-${source}-${target}-${Date.now()}`,
    source,
    target,
    animated: true,
    style: { stroke: '#67c23a', strokeWidth: 2 },
  }
}

function createActionNode(
  item: { id: string; label: string; source: string },
  position: { x: number; y: number },
): Node {
  return {
    id: `action-${item.id}-${Date.now()}`,
    type: 'action',
    position,
    data: {
      label: item.label,
      paletteId: item.id,
      source: item.source,
    },
  }
}

function insertTemplateOnEdge(
  item: { id: string; label: string; source: string },
  edge: Edge,
) {
  const position = edgeMidpoint(props.nodes, edge)
  const actionNode = createActionNode(item, position)

  const nextEdges = props.edges
    .filter((e) => e.id !== edge.id)
    .concat([
      createWorkflowEdge(edge.source, actionNode.id),
      createWorkflowEdge(actionNode.id, edge.target),
    ])

  emit('update:nodes', [...props.nodes, actionNode])
  emit('update:edges', nextEdges)
}

const displayEdges = computed(() =>
  props.edges.map((edge) => ({
    ...edge,
    style: edgeStyle(edge),
    interactionWidth: 20,
  })),
)

function onDragOver(event: DragEvent) {
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }

  const raw = event.dataTransfer?.types.includes('application/workflow-action')
  if (!raw) return

  const point = screenToFlowCoordinate({
    x: event.clientX,
    y: event.clientY,
  })
  const hit = findNearestStationEdge(props.nodes, props.edges, point)
  hoverEdgeId.value = hit?.id ?? null
}

function onDragLeave() {
  hoverEdgeId.value = null
}

function onDrop(event: DragEvent) {
  event.preventDefault()
  hoverEdgeId.value = null

  const raw = event.dataTransfer?.getData('application/workflow-action')
  if (!raw) return

  const item = JSON.parse(raw) as {
    id: string
    label: string
    source: string
  }

  const dropPoint = screenToFlowCoordinate({
    x: event.clientX,
    y: event.clientY,
  })

  const hitEdge = findNearestStationEdge(props.nodes, props.edges, dropPoint)
  if (hitEdge) {
    insertTemplateOnEdge(item, hitEdge)
    return
  }

  const newNode = createActionNode(item, {
    x: dropPoint.x - 52,
    y: dropPoint.y - 18,
  })
  emit('update:nodes', [...props.nodes, newNode])
}
</script>

<template>
  <div class="workflow-map-canvas-host">
    <VueFlow
      :nodes="nodes"
      :edges="displayEdges"
      :node-types="nodeTypes"
      class="workflow-map-canvas"
      :default-viewport="{ zoom: 1, x: 0, y: 0 }"
      :min-zoom="0.25"
      :max-zoom="1.5"
      @update:nodes="emit('update:nodes', $event)"
      @update:edges="emit('update:edges', $event)"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
    >
      <Background pattern-color="#e4e7ed" :gap="16" />
      <Controls />
    </VueFlow>
  </div>
</template>

<style scoped>
.workflow-map-canvas-host {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: #f5f7fa;
  border-radius: 0 0 8px 0;
}

.workflow-map-canvas,
.workflow-map-canvas-host :deep(.vue-flow) {
  width: 100%;
  height: 100%;
}

.workflow-map-canvas-host :deep(.vue-flow__edge-path) {
  stroke-width: 2;
}
</style>

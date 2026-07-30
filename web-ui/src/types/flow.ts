export type ComposeMode = 'skill' | 'template'

export type FlowNodeKind = 'basic' | 'skill' | 'template'

export interface FlowPaletteItem {
  id: string
  label: string
  kind: FlowNodeKind
  description?: string
}

/** 持久化快照，避免 Vue Flow 泛型在 store 中递归过深 */
export interface FlowCanvasSnapshot {
  nodes: unknown[]
  edges: unknown[]
}

export interface SavedFlowDefinition {
  id: string
  name: string
  kind: 'skill' | 'template'
  canvas: FlowCanvasSnapshot
  updatedAt: string
}

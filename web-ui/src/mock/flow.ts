import type { FlowPaletteItem, SavedFlowDefinition } from '@/types/flow'

export const mockBasicActions: FlowPaletteItem[] = [
  {
    id: 'basic-move-dual',
    label: '双臂协同移动',
    kind: 'basic',
    description: '双机械臂协同移动到目标点',
  },
  {
    id: 'basic-arms-close',
    label: '双臂合拢',
    kind: 'basic',
    description: '双机械臂合拢双臂',
  },
  {
    id: 'basic-camera-locate',
    label: '相机采集定位',
    kind: 'basic',
    description: '相机采集并返回定位结果',
  },
  {
    id: 'basic-agv-move',
    label: '移动 AGV',
    kind: 'basic',
    description: '移动 AGV 到目标地点',
  },
  {
    id: 'basic-pick-empty',
    label: '空卷取卷',
    kind: 'basic',
    description: '从料架取空卷',
  },
  {
    id: 'basic-place-vehicle',
    label: '车载放卷',
    kind: 'basic',
    description: '将卷放置到车载料架',
  },
  {
    id: 'basic-load-slitter',
    label: '分切机上卷',
    kind: 'basic',
    description: '将卷安装至分切机',
  },
  {
    id: 'basic-pick-full',
    label: '满卷取卷',
    kind: 'basic',
    description: '从分切机取满卷',
  },
  {
    id: 'basic-place-rack',
    label: '成品架放卷',
    kind: 'basic',
    description: '将满卷放置到成品架',
  },
]

/** 开发者预置示例：便于模板编排与用户组任务演示 */
export const mockSavedSkills: SavedFlowDefinition[] = [
  {
    id: 'skill-pick-full',
    name: '分切机取满卷',
    kind: 'skill',
    canvas: { nodes: [{ id: 'n1' }, { id: 'n2' }, { id: 'n3' }], edges: [{ id: 'e1' }] },
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'skill-place-rack',
    name: '成品架放卷',
    kind: 'skill',
    canvas: { nodes: [{ id: 'n1' }, { id: 'n2' }], edges: [{ id: 'e1' }] },
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'skill-pick-empty',
    name: '空卷取卷上机',
    kind: 'skill',
    canvas: { nodes: [{ id: 'n1' }, { id: 'n2' }, { id: 'n3' }, { id: 'n4' }], edges: [{ id: 'e1' }] },
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

export const mockSavedTemplates: SavedFlowDefinition[] = [
  {
    id: 'tpl-unload-double',
    name: '卸料双卷',
    kind: 'template',
    canvas: { nodes: [{ id: 'n1' }, { id: 'n2' }], edges: [{ id: 'e1' }] },
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tpl-unload-single',
    name: '卸料单卷',
    kind: 'template',
    canvas: { nodes: [{ id: 'n1' }], edges: [] },
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tpl-load-empty',
    name: '空卷上料',
    kind: 'template',
    canvas: { nodes: [{ id: 'n1' }, { id: 'n2' }], edges: [{ id: 'e1' }] },
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

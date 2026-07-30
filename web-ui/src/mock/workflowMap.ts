import type { MapStation, WorkflowPaletteItem } from '@/types/workflow'

export const MAP_WIDTH = 960
export const MAP_HEIGHT = 560

function slitterCluster(
  prefix: '11' | '12',
  originX: number,
  topRowY: number,
  bottomRowY: number,
): MapStation[] {
  const aLabels =
    prefix === '12'
      ? ['12A1', '12N', '12A3', '12A4']
      : ['11A1', '11A2', '11N', '11A4']
  const bLabels = [`${prefix}B1`, `${prefix}B2`, `${prefix}B3`, `${prefix}B4`]
  const cols = [0, 65, 130, 195]

  const top = aLabels.map((label, i) => ({
    id: `st-${label}`,
    label,
    type: 'slitter' as const,
    x: originX + cols[i],
    y: topRowY,
  }))
  const bottom = bLabels.map((label, i) => ({
    id: `st-${label}`,
    label,
    type: 'slitter' as const,
    x: originX + cols[i],
    y: bottomRowY,
  }))
  return [...top, ...bottom]
}

function rackGroup(group: number, originX: number, originY: number): MapStation[] {
  const colOffset = [0, 40]
  const rowOffset = [0, 60, 120]
  const stations: MapStation[] = []
  for (let col = 0; col < 2; col += 1) {
    for (let row = 0; row < 3; row += 1) {
      const label = `${group}-${col * 3 + row + 1}`
      stations.push({
        id: `st-${label}`,
        label,
        type: 'rack',
        x: originX + colOffset[col]!,
        y: originY + rowOffset[row]!,
      })
    }
  }
  return stations
}

/** 空滚架：左右两列各 4 位，与场地参数地图一致 */
function tubeRackGroup(
  side: 'K1' | 'K2',
  leftColX: number,
  rightColX: number,
  startY: number,
): MapStation[] {
  const rowGap = 36
  const leftLabels =
    side === 'K1'
      ? ['K1-1', 'K1-2', 'K1-3', 'K1-4']
      : ['K2-5', 'K2-6', 'K2-7', 'K2-8']
  const rightLabels =
    side === 'K1'
      ? ['K1-5', 'K1-6', 'K1-7', 'K1-8']
      : ['K2-1', 'K2-2', 'K2-3', 'K2-4']

  const stations: MapStation[] = []
  for (let row = 0; row < 4; row += 1) {
    stations.push({
      id: `st-${leftLabels[row]}`,
      label: leftLabels[row]!,
      type: 'tube',
      x: leftColX,
      y: startY + row * rowGap,
    })
    stations.push({
      id: `st-${rightLabels[row]}`,
      label: rightLabels[row]!,
      type: 'tube',
      x: rightColX,
      y: startY + row * rowGap,
    })
  }
  return stations
}

export const mapStations: MapStation[] = [
  ...slitterCluster('12', 100, 48, 108),
  ...slitterCluster('11', 620, 48, 108),
  ...tubeRackGroup('K1', 12, 58, 220),
  ...tubeRackGroup('K2', 824, 870, 220),
  ...rackGroup(1, 180, 360),
  ...rackGroup(2, 300, 360),
  ...rackGroup(3, 420, 360),
  ...rackGroup(4, 540, 360),
]

export const workflowPaletteItems: WorkflowPaletteItem[] = [
  { id: 'wf-move-agv', label: '移动 AGV', description: '移动至目标工位', source: 'builtin' },
  { id: 'wf-pick-empty', label: '空卷取卷', description: '从辅料料架取空卷', source: 'builtin' },
  { id: 'wf-place-vehicle', label: '车载放卷', description: '放置到车载料架', source: 'builtin' },
  { id: 'wf-load-slitter', label: '分切机上卷', description: '空卷安装至分切机', source: 'builtin' },
  { id: 'wf-pick-full', label: '满卷取卷', description: '从分切机取满卷', source: 'builtin' },
  { id: 'wf-place-rack', label: '成品架放卷', description: '满卷放置至成品架', source: 'builtin' },
  { id: 'wf-pick-vehicle', label: '车载取卷', description: '从车载料架取卷', source: 'builtin' },
]

export const slitterLineOptions = [
  { value: 'line-11', label: '11 线（11A/11B）' },
  { value: 'line-12', label: '12 线（12A/12B）' },
]

export const mockSiteOccupancy = {
  slitter: ['12A1', '12B1', '11A2', '11B3'],
  rack: ['1-1', '1-2', '2-3', '3-5'],
  tube: ['K1-3', 'K2-1', 'K2-6'],
}

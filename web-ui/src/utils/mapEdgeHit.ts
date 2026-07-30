import type { Edge, Node } from '@vue-flow/core'

const STATION_SIZE: Record<string, { width: number; height: number }> = {
  slitter: { width: 48, height: 22 },
  rack: { width: 28, height: 28 },
  tube: { width: 44, height: 22 },
}

function stationSize(node: Node) {
  const type = (node.data as { stationType?: string })?.stationType
  return STATION_SIZE[type ?? 'slitter'] ?? STATION_SIZE.slitter
}

/** 工位节点连线锚点：source=底部，target=顶部 */
export function getStationAnchor(node: Node, role: 'source' | 'target') {
  const measured = (node as Node & { dimensions?: { width: number; height: number } }).dimensions
  const { width, height } = measured?.width
    ? { width: measured.width, height: measured.height }
    : stationSize(node)
  const x = node.position.x + width / 2
  const y = role === 'source' ? node.position.y + height : node.position.y
  return { x, y }
}

export function distancePointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - x1, py - y1)
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

/** 查找 drop 点最近的「工位 ↔ 工位」连线 */
export function findNearestStationEdge(
  nodes: Node[],
  edges: Edge[],
  point: { x: number; y: number },
  threshold = 28,
): Edge | null {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  let nearest: Edge | null = null
  let minDist = threshold

  for (const edge of edges) {
    const source = nodeMap.get(edge.source)
    const target = nodeMap.get(edge.target)
    if (source?.type !== 'station' || target?.type !== 'station') continue

    const from = getStationAnchor(source, 'source')
    const to = getStationAnchor(target, 'target')
    const dist = distancePointToSegment(point.x, point.y, from.x, from.y, to.x, to.y)
    if (dist < minDist) {
      minDist = dist
      nearest = edge
    }
  }

  return nearest
}

/** 连线中点，用于插入模板节点 */
export function edgeMidpoint(nodes: Node[], edge: Edge) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const source = nodeMap.get(edge.source)!
  const target = nodeMap.get(edge.target)!
  const from = getStationAnchor(source, 'source')
  const to = getStationAnchor(target, 'target')
  return {
    x: (from.x + to.x) / 2 - 52,
    y: (from.y + to.y) / 2 - 18,
  }
}

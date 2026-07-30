import type { TelemetrySeries } from '@/types/telemetry'

const SERIES_META: Omit<TelemetrySeries, 'data'>[] = [
  { key: 'agv-speed', label: 'AGV 速度', unit: 'm/s', color: '#409eff' },
  { key: 'left-load', label: '左臂负载', unit: 'kg', color: '#67c23a' },
  { key: 'right-load', label: '右臂负载', unit: 'kg', color: '#e6a23c' },
  { key: 'battery', label: '电池电量', unit: '%', color: '#909399' },
]

function randomAround(base: number, spread: number) {
  return base + (Math.random() - 0.5) * spread
}

export function createInitialTelemetry(length = 24): TelemetrySeries[] {
  return SERIES_META.map((meta, index) => {
    const bases = [0.8, 12, 10, 86]
    const spreads = [0.3, 4, 4, 5]
    const base = bases[index] ?? 1
    const spread = spreads[index] ?? 1
    return {
      ...meta,
      data: Array.from({ length }, (_, i) =>
        randomAround(base + Math.sin(i / 3) * spread * 0.3, spread),
      ),
    }
  })
}

export function appendTelemetryPoint(series: TelemetrySeries[]): TelemetrySeries[] {
  return series.map((item, index) => {
    const last = item.data[item.data.length - 1] ?? 0
    const deltas = [0.08, 0.6, 0.5, -0.15]
    const delta = deltas[index] ?? 0
    const next = Math.max(0, last + (Math.random() - 0.45) * delta)
    const data = [...item.data.slice(-23), Number(next.toFixed(2))]
    return { ...item, data }
  })
}

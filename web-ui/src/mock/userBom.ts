import type {
  RackStationBom,
  SecurityBomParams,
  SlitterStationBom,
  TubeStationBom,
  UserBomSnapshot,
} from '@/types/userBom'

const SLITTER_12_TOP = ['12A1', '12N', '12A3', '12A4']
const SLITTER_12_BOTTOM = ['12B1', '12B2', '12B3', '12B4']
const SLITTER_11_TOP = ['11A1', '11A2', '11N', '11A4']
const SLITTER_11_BOTTOM = ['11B1', '11B2', '11B3', '11B4']

const slitterDefaults: Record<string, Partial<SlitterStationBom>> = {
  '12A1': { leftChuck: 50, rollerLength: 1280, rightChuck: 151 },
  '12B1': { leftChuck: 36, rollerLength: 0, rightChuck: 138 },
}

function makeSlitter(label: string): SlitterStationBom {
  const preset = slitterDefaults[label]
  return {
    id: `slitter-${label}`,
    label,
    leftChuck: preset?.leftChuck ?? null,
    rollerLength: preset?.rollerLength ?? 1075,
    rightChuck: preset?.rightChuck ?? null,
  }
}

function makeTube(label: string, defaultLength = 1430): TubeStationBom {
  return {
    id: `tube-${label}`,
    label,
    productLength: defaultLength,
  }
}

function makeRack(label: string, defaultLength = 1241): RackStationBom {
  return {
    id: `rack-${label}`,
    label,
    productLength: defaultLength,
  }
}

export const SLITTER_STATION_LABELS = [
  ...SLITTER_12_TOP,
  ...SLITTER_12_BOTTOM,
  ...SLITTER_11_TOP,
  ...SLITTER_11_BOTTOM,
]

export const TUBE_STATION_LABELS = [
  ...Array.from({ length: 8 }, (_, i) => `K1-${i + 1}`),
  ...Array.from({ length: 8 }, (_, i) => `K2-${i + 1}`),
]

export const RACK_STATION_LABELS = Array.from({ length: 4 }, (_, g) =>
  Array.from({ length: 6 }, (_, i) => `${g + 1}-${i + 1}`),
).flat()

export const defaultSecurityParams: SecurityBomParams = {
  globalSecurityEnabled: true,
  bodySecurityEnabled: true,
  bodyDetectionDistance: 30,
  armCollisionLevel: 3,
  agvStopDistance: 500,
}

export function createDefaultUserBom(): UserBomSnapshot {
  return {
    slitter: SLITTER_STATION_LABELS.map(makeSlitter),
    tube: TUBE_STATION_LABELS.map((label) => makeTube(label)),
    rack: RACK_STATION_LABELS.map((label) => makeRack(label)),
    security: { ...defaultSecurityParams },
    updatedAt: new Date().toISOString(),
  }
}

export const mockUserBom = createDefaultUserBom()

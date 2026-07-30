export type SettingsTab = 'device-params' | 'user-bom'

/** 工位类别（由 name 推断） */
export type StationCategory =
  | 'charge'
  | 'prepare'
  | 'tube'
  | 'slitter'
  | 'rack'
  | 'other'

/** 设备参数单条记录，字段与 coord_table.csv 一致 */
export interface DeviceParamRecord {
  id: string
  name: string
  deviceId: number | null
  agvPoint: number | null
  orientation: string
  length: number | null
  robotX: number | null
  robotY: number | null
  robotZ: number | null
  robotThX: number | null
  robotThY: number | null
  robotThZ: number | null
  agvX: number | null
  agvY: number | null
  agvTh: number | null
  area: number | null
  tongL: number | null
  tongR: number | null
}

export interface DeviceParamFilters {
  keyword: string
  category: StationCategory | 'all'
  area: number | 'all'
}

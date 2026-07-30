import type { StationCategory } from '@/types/settings'

export const SETTINGS_TAB_LABELS = {
  'device-params': '设备参数',
  'user-bom': '用户 BOM',
} as const

export const STATION_CATEGORY_LABELS: Record<StationCategory, string> = {
  charge: '充电位',
  prepare: '准备位置',
  tube: '辅料料架',
  slitter: '分切机',
  rack: '成品架',
  other: '其他',
}

export const DEVICE_PARAM_SOURCE = 'coord_table.csv'

/** 表格列定义 */
export const DEVICE_PARAM_COLUMNS = [
  { prop: 'name', label: '工位名称', minWidth: 120, fixed: 'left' as const },
  { prop: 'deviceId', label: '设备 ID', width: 88 },
  { prop: 'agvPoint', label: 'AGV 导航点', width: 100 },
  { prop: 'orientation', label: '朝向', width: 80 },
  { prop: 'length', label: '长度', width: 80 },
  { prop: 'robotX', label: 'robotX', width: 80 },
  { prop: 'robotY', label: 'robotY', width: 80 },
  { prop: 'robotZ', label: 'robotZ', width: 80 },
  { prop: 'robotThX', label: 'robotThX', width: 90 },
  { prop: 'robotThY', label: 'robotThY', width: 90 },
  { prop: 'robotThZ', label: 'robotThZ', width: 90 },
  { prop: 'agvX', label: 'AGV-X', width: 90 },
  { prop: 'agvY', label: 'AGV-Y', width: 90 },
  { prop: 'agvTh', label: 'AGV-th', width: 90 },
  { prop: 'area', label: '区域', width: 70 },
  { prop: 'tongL', label: 'tong-L', width: 80 },
  { prop: 'tongR', label: 'tong-R', width: 80 },
]

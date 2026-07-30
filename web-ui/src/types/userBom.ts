/** 用户 BOM · 用户可自定义的产品/频繁变化参数 */

export interface SlitterStationBom {
  id: string
  label: string
  /** 左夹头游标读数 cm */
  leftChuck: number | null
  /** 负载滚筒长度 mm */
  rollerLength: number | null
  /** 右夹头游标读数 cm */
  rightChuck: number | null
}

export interface TubeStationBom {
  id: string
  label: string
  /** 产品长度规格 mm */
  productLength: number | null
}

export interface RackStationBom {
  id: string
  label: string
  /** 产品长度规格 mm */
  productLength: number | null
}

export interface SecurityBomParams {
  globalSecurityEnabled: boolean
  bodySecurityEnabled: boolean
  /** 本体安防检测距离 cm */
  bodyDetectionDistance: number | null
  /** 机械臂碰撞等级 */
  armCollisionLevel: number | null
  /** AGV 底盘接近停止距离 mm */
  agvStopDistance: number | null
}

export interface UserBomSnapshot {
  slitter: SlitterStationBom[]
  tube: TubeStationBom[]
  rack: RackStationBom[]
  security: SecurityBomParams
  updatedAt: string
}

export type UserBomSection = 'site' | 'security'

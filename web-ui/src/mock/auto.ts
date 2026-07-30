import type { AutoTask } from '@/types/auto'

/** 均由调度系统根据用户规则、触发时机与当前空位实时生成 */
export const mockAutoTasks: AutoTask[] = [
  {
    id: 'task-01',
    processName: '11线上5卷.txt',
    steps: [
      { id: 's1', order: 1, action: '移动AGV', target: '2号料架1号位3层', armState: '不收臂' },
      { id: 's2', order: 2, action: '空卷取卷', target: '2号料架1号位3层', armState: '不收臂' },
      { id: 's3', order: 3, action: '车载放卷', target: '2号料架1号位3层', armState: '不收臂' },
      { id: 's4', order: 4, action: '空卷取卷', target: '2号料架1号位2层', armState: '不收臂' },
      { id: 's5', order: 5, action: '移动AGV', target: '2号分切机4号位', armState: '不收臂' },
      { id: 's6', order: 6, action: '分切机上卷', target: '2号分切机4号位', armState: '不收臂' },
      { id: 's7', order: 7, action: '移动AGV', target: '2号分切机5号位', armState: '各自收臂' },
      { id: 's8', order: 8, action: '车载取卷', target: '2号分切机5号位', armState: '不收臂' },
      { id: 's9', order: 9, action: '分切机上卷', target: '2号分切机5号位', armState: '不收臂' },
    ],
  },
  {
    id: 'task-02',
    processName: '卸料双卷批次_A.txt',
    steps: [
      { id: 's1', order: 1, action: '移动AGV', target: '1号分切机12A1', armState: '不收臂' },
      { id: 's2', order: 2, action: '满卷取卷', target: '1号分切机12A1', armState: '不收臂' },
      { id: 's3', order: 3, action: '移动AGV', target: '1号成品架1-1', armState: '各自收臂' },
      { id: 's4', order: 4, action: '成品架放卷', target: '1号成品架1-1', armState: '不收臂' },
      { id: 's5', order: 5, action: '移动AGV', target: '1号分切机12B1', armState: '不收臂' },
      { id: 's6', order: 6, action: '满卷取卷', target: '1号分切机12B1', armState: '不收臂' },
      { id: 's7', order: 7, action: '移动AGV', target: '1号成品架1-2', armState: '各自收臂' },
      { id: 's8', order: 8, action: '成品架放卷', target: '1号成品架1-2', armState: '不收臂' },
    ],
  },
  {
    id: 'task-03',
    processName: '空卷上料_12A3.txt',
    steps: [
      { id: 's1', order: 1, action: '移动AGV', target: '2号料架2号位1层', armState: '不收臂' },
      { id: 's2', order: 2, action: '空卷取卷', target: '2号料架2号位1层', armState: '不收臂' },
      { id: 's3', order: 3, action: '移动AGV', target: '1号分切机12A3', armState: '各自收臂' },
      { id: 's4', order: 4, action: '分切机上卷', target: '1号分切机12A3', armState: '不收臂' },
    ],
  },
]

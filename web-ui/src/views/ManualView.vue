<script setup lang="ts">
import { computed } from 'vue'
import {
  View,
  VideoCamera,
  Van,
  Cpu,
  Operation,
  Connection,
  VideoPlay,
} from '@element-plus/icons-vue'
import {
  CAMERA_ROLE_LABELS,
  IO_SIGNAL_TYPE_LABELS,
  ROBOT_FACE_LABELS,
  SUBSYSTEM_MOTION_LABELS,
} from '@/constants/labels'
import { useManualStore } from '@/stores/manual'
import type { IoSignal, IoSignalType, RobotCamera, SubsystemMotionState } from '@/types/manual'

const manualStore = useManualStore()
const perception = computed(() => manualStore.perception)

function ioTypeLabel(type: IoSignalType) {
  return IO_SIGNAL_TYPE_LABELS[type]
}

function motionTagType(state: SubsystemMotionState) {
  const map: Record<SubsystemMotionState, 'success' | 'warning' | 'danger' | 'info'> = {
    idle: 'info',
    moving: 'success',
    error: 'danger',
  }
  return map[state]
}

function safetySignalLabel(signal: IoSignal) {
  if (signal.type === 'electronic-skin') {
    return signal.value ? '碰撞' : '正常'
  }
  if (signal.type === 'light-curtain') {
    return signal.value ? '正常' : '遮挡'
  }
  if (signal.type === 'switch' && signal.id === 'io-estop') {
    return signal.value ? '未触发' : '已拍下'
  }
  if (signal.type === 'indicator') {
    return signal.value ? '灯亮' : '灯灭'
  }
  return signal.value ? 'ON' : 'OFF'
}

function safetySignalType(signal: IoSignal) {
  if (signal.type === 'electronic-skin') {
    return signal.value ? 'danger' : 'success'
  }
  if (signal.type === 'light-curtain') {
    return signal.value ? 'success' : 'danger'
  }
  if (signal.type === 'switch' && signal.id === 'io-estop') {
    return signal.value ? 'success' : 'danger'
  }
  return signal.value ? 'success' : 'info'
}

function openCamera(camera: RobotCamera) {
  manualStore.openCameraStream(camera)
}
</script>

<template>
  <div class="manual-view">
    <el-row class="manual-row" :gutter="16">
      <el-col :xs="24" :lg="14">
        <section class="page-card manual-section">
          <header class="section-header">
            <div class="section-header__title">
              <el-icon><View /></el-icon>
              <span>感知展示</span>
            </div>
            <span class="section-header__hint">安防相机 · 传感器 IO · AGV · 机械臂</span>
          </header>

          <div class="subsection">
            <h4 class="subsection__title">
              <el-icon><VideoCamera /></el-icon>
              安防相机
            </h4>
            <div class="camera-grid">
              <div v-for="camera in perception.cameras" :key="camera.id" class="camera-card">
                <div class="camera-card__header">
                  <div>
                    <div class="camera-card__name">{{ camera.name }}</div>
                    <div class="camera-card__location">
                      {{ ROBOT_FACE_LABELS[camera.face] }} · {{ camera.purpose }}
                    </div>
                  </div>
                  <el-tag :type="camera.online ? 'success' : 'danger'" size="small" effect="light">
                    {{ camera.online ? '在线' : '离线' }}
                  </el-tag>
                </div>
                <el-button
                  type="primary"
                  plain
                  size="small"
                  :icon="VideoPlay"
                  :disabled="!camera.online"
                  @click="openCamera(camera)"
                >
                  查看视频
                </el-button>
              </div>
            </div>
          </div>

          <div class="subsection">
            <h4 class="subsection__title">
              <el-icon><Connection /></el-icon>
              传感器 · IO 模块
            </h4>
            <el-table
              :data="perception.ioSignals"
              border
              stripe
              size="small"
              class="io-table"
              :header-cell-style="{ background: '#fafafa', color: '#606266', fontWeight: 600 }"
            >
              <el-table-column prop="name" label="信号名称" min-width="120" />
              <el-table-column label="类型" min-width="100" align="center">
                <template #default="{ row }">
                  {{ ioTypeLabel(row.type) }}
                </template>
              </el-table-column>
              <el-table-column prop="module" label="IO 模块" min-width="100" align="center" />
              <el-table-column prop="channel" label="通道" width="80" align="center" />
              <el-table-column label="信号" width="88" align="center">
                <template #default="{ row }">
                  <el-tag :type="safetySignalType(row)" size="small" effect="light">
                    {{ safetySignalLabel(row) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="remark" label="备注" min-width="140" show-overflow-tooltip />
            </el-table>
          </div>

          <div class="subsection device-status-row">
            <div class="device-status-card">
              <h4 class="subsection__title">
                <el-icon><Van /></el-icon>
                AGV
              </h4>
              <div class="status-panel__row">
                <span class="status-label">设备</span>
                <span>{{ perception.agv.name }}</span>
              </div>
              <div class="status-panel__row">
                <span class="status-label">状态</span>
                <el-tag :type="motionTagType(perception.agv.state)" size="small" effect="light">
                  {{ SUBSYSTEM_MOTION_LABELS[perception.agv.state] }}
                </el-tag>
              </div>
              <div class="status-panel__row">
                <span class="status-label">位置</span>
                <span>{{ perception.agv.position }}</span>
              </div>
              <div class="status-panel__row">
                <span class="status-label">电量</span>
                <span>{{ perception.agv.battery }}%</span>
              </div>
              <div class="status-panel__row">
                <span class="status-label">速度</span>
                <span>{{ perception.agv.speed }} m/s</span>
              </div>
              <div v-if="perception.agv.errorMessage" class="status-panel__error">
                {{ perception.agv.errorMessage }}
              </div>
            </div>

            <div class="device-status-card">
              <h4 class="subsection__title">
                <el-icon><Cpu /></el-icon>
                机械臂
              </h4>
              <div v-for="arm in perception.arms" :key="arm.id" class="arm-status">
                <div class="arm-status__header">
                  <span class="arm-status__name">{{ arm.name }}</span>
                  <el-tag :type="motionTagType(arm.state)" size="small" effect="light">
                    {{ SUBSYSTEM_MOTION_LABELS[arm.state] }}
                  </el-tag>
                </div>
                <div class="status-panel__row">
                  <span class="status-label">当前动作</span>
                  <span>{{ arm.currentAction ?? '—' }}</span>
                </div>
                <div v-if="arm.errorMessage" class="status-panel__error">
                  {{ arm.errorMessage }}
                </div>
              </div>
            </div>
          </div>
        </section>
      </el-col>

      <el-col :xs="24" :lg="10">
        <section class="page-card manual-section control-section">
          <header class="section-header">
            <div class="section-header__title">
              <el-icon><Operation /></el-icon>
              <span>子系统控制</span>
            </div>
            <span class="section-header__hint">关键手动操作（占位，待对接）</span>
          </header>

          <div class="control-tabs">
            <button
              v-for="tab in manualStore.controlTabs"
              :key="tab.key"
              class="control-tab"
              :class="{ active: manualStore.activeControlTab === tab.key }"
              @click="manualStore.activeControlTab = tab.key"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="control-list">
            <div
              v-for="action in manualStore.filteredControlActions"
              :key="action.id"
              class="control-item"
              :class="{ critical: action.critical }"
            >
              <div class="control-item__info">
                <div class="control-item__label">
                  {{ action.label }}
                  <el-tag v-if="action.critical" type="danger" size="small" effect="plain">关键</el-tag>
                </div>
                <div class="control-item__desc">{{ action.description }}</div>
              </div>
              <el-button
                :type="action.critical ? 'danger' : 'primary'"
                plain
                size="small"
                @click="manualStore.runControlAction(action.id)"
              >
                执行
              </el-button>
            </div>
          </div>

          <div class="control-placeholder">
            <p>相机「执行」将打开对应码流弹窗；其余指令待后端接口对接。</p>
          </div>
        </section>
      </el-col>
    </el-row>

    <el-dialog
      v-model="manualStore.cameraDialogVisible"
      :title="manualStore.activeCamera?.name ?? '安防相机'"
      width="720px"
      destroy-on-close
      @close="manualStore.closeCameraStream"
    >
      <div class="stream-meta">
        <span>
          {{ manualStore.activeCamera ? ROBOT_FACE_LABELS[manualStore.activeCamera.face] : '' }}
          · {{ manualStore.activeCamera?.purpose }}
        </span>
        <el-tag size="small" effect="light">
          {{ manualStore.activeCamera ? CAMERA_ROLE_LABELS[manualStore.activeCamera.role] : '' }}
        </el-tag>
      </div>
      <div class="stream-viewport">
        <el-icon :size="48" color="#4a5568"><VideoCamera /></el-icon>
        <p>视频码流占位区域</p>
        <span>接入 RTSP / WebRTC 后在此播放实时画面</span>
      </div>
      <template #footer>
        <el-button @click="manualStore.closeCameraStream">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.manual-view {
  width: 100%;
}

.manual-section {
  padding: 16px;
  margin-bottom: 16px;
}

.manual-row .el-col:last-child .manual-section {
  margin-bottom: 0;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.section-header__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.section-header__hint {
  font-size: 12px;
  color: var(--text-secondary);
}

.subsection {
  margin-bottom: 20px;
}

.subsection:last-child {
  margin-bottom: 0;
}

.subsection__title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.io-table {
  width: 100%;
}

.camera-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}

.camera-card {
  padding: 12px;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: #fafafa;
}

.camera-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.camera-card__name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.camera-card__location {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.device-status-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.device-status-card {
  padding: 14px;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: #fafafa;
}

.status-panel__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  font-size: 13px;
  color: var(--text-primary);
}

.status-label {
  flex-shrink: 0;
  color: var(--text-secondary);
}

.status-panel__error {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  background: #fef0f0;
  color: #f56c6c;
  font-size: 12px;
}

.arm-status {
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px dashed #e4e7ed;
}

.arm-status:last-child {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

.arm-status__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.arm-status__name {
  font-size: 14px;
  font-weight: 500;
}

.control-section {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.control-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.control-tab {
  padding: 6px 14px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
  color: var(--text-regular);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.control-tab:hover {
  color: var(--primary-color);
  border-color: #b3d8ff;
}

.control-tab.active {
  color: var(--primary-color);
  border-color: var(--primary-color);
  background: #ecf5ff;
}

.control-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.control-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: #fafafa;
}

.control-item.critical {
  border-color: #fde2e2;
  background: #fffbfb;
}

.control-item__label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.control-item__desc {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.5;
}

.control-placeholder {
  margin-top: auto;
  padding-top: 16px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.control-placeholder p {
  margin: 0;
}

.stream-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--text-regular);
}

.stream-viewport {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 360px;
  border-radius: 8px;
  background: #1a2332;
  color: #8b95a5;
  text-align: center;
}

.stream-viewport p {
  margin: 8px 0 0;
  font-size: 15px;
  color: #c0c4cc;
}

.stream-viewport span {
  font-size: 13px;
}

@media (min-width: 1200px) {
  .control-section {
    min-height: calc(100% - 16px);
  }
}

@media (max-width: 992px) {
  .manual-section {
    margin-bottom: 16px;
  }
}
</style>

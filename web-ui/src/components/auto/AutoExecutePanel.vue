<script setup lang="ts">
import { computed } from 'vue'
import { VideoPlay, VideoPause, CircleClose, RefreshRight, FullScreen, CircleCheck } from '@element-plus/icons-vue'
import { TASK_RUN_STATE_LABELS } from '@/constants/auto'
import FoxgloveViewport from '@/components/auto/FoxgloveViewport.vue'
import { useAutoStore } from '@/stores/auto'
import type { TaskRunState } from '@/types/auto'

const autoStore = useAutoStore()

const taskSelectDisabled = computed(
  () => autoStore.runState === 'running' || autoStore.runState === 'paused',
)

function runStateTagType(state: TaskRunState) {
  const map: Record<TaskRunState, 'success' | 'warning' | 'danger' | 'info'> = {
    idle: 'info',
    running: 'success',
    paused: 'warning',
    completed: 'success',
    cancelled: 'danger',
  }
  return map[state]
}

function handleTaskChange(taskId: string) {
  autoStore.selectTask(taskId)
}

function flowRowClassName({ row }: { row: { order: number } }) {
  const isCurrent =
    autoStore.currentStepOrder === row.order &&
    (autoStore.runState === 'running' || autoStore.runState === 'paused')
  return isCurrent ? 'flow-row--current' : ''
}
</script>

<template>
  <div class="execute-panel">
    <div class="execute-panel__left page-card">
      <header class="panel-header">
        <h3>选择任务</h3>
        <el-tag :type="runStateTagType(autoStore.runState)" size="small" effect="light">
          {{ TASK_RUN_STATE_LABELS[autoStore.runState] }}
        </el-tag>
      </header>

      <div class="process-select">
        <label class="process-select__label">工艺名</label>
        <el-select
          :model-value="autoStore.selectedTaskId"
          placeholder="请选择工艺任务"
          class="process-select__input"
          :disabled="taskSelectDisabled"
          @change="handleTaskChange"
        >
          <el-option
            v-for="task in autoStore.tasks"
            :key="task.id"
            :label="task.processName"
            :value="task.id"
          />
        </el-select>
      </div>

      <div v-if="autoStore.selectedTask" class="process-flow">
        <div class="process-flow__title">工艺流程</div>
        <div class="execution-progress">
          <div class="execution-progress__meta">
            <span>动作进度</span>
            <strong>{{ autoStore.runState === 'completed' ? autoStore.selectedTask.steps.length : Math.max(0, autoStore.currentStepOrder - 1) }} / {{ autoStore.selectedTask.steps.length }}</strong>
          </div>
          <el-progress :percentage="autoStore.progressPercent" :show-text="false" :stroke-width="7" />
          <p v-if="autoStore.currentStep && autoStore.runState === 'running'" class="execution-progress__current">
            当前动作：{{ autoStore.currentStep.action }} · {{ autoStore.currentStep.target }}
          </p>
          <p v-else class="execution-progress__current">{{ autoStore.runState === 'completed' ? '全部动作已完成' : '任务尚未开始' }}</p>
        </div>
        <el-table
          :data="autoStore.selectedTask.steps"
          border
          stripe
          size="small"
          class="process-flow-table"
          :row-class-name="flowRowClassName"
          empty-text="暂无工艺步骤"
          :header-cell-style="{ background: '#fafafa', color: '#606266', fontWeight: 600 }"
        >
          <el-table-column prop="order" label="序号" width="56" align="center" />
          <el-table-column prop="action" label="动作" min-width="100" />
          <el-table-column prop="target" label="目标点位" min-width="140" show-overflow-tooltip />
          <el-table-column prop="armState" label="收臂状态" width="96" align="center" />
        </el-table>
      </div>

      <div class="task-actions">
        <el-button
          type="primary"
          :icon="VideoPlay"
          :disabled="!autoStore.canExecute"
          @click="autoStore.executeTask"
        >
          执行
        </el-button>
        <el-button
          :icon="VideoPause"
          :disabled="!autoStore.canPauseResume"
          @click="autoStore.togglePauseResume"
        >
          {{ autoStore.pauseResumeLabel }}
        </el-button>
        <el-button
          type="success"
          plain
          :icon="CircleCheck"
          :disabled="autoStore.runState !== 'running'"
          @click="autoStore.completeCurrentStep"
        >
          完成当前动作
        </el-button>
        <el-button
          type="danger"
          plain
          :icon="CircleClose"
          :disabled="!autoStore.canCancel"
          @click="autoStore.cancelTask"
        >
          撤销
        </el-button>
        <el-button
          v-if="autoStore.runState === 'completed' || autoStore.runState === 'cancelled'"
          :icon="RefreshRight"
          @click="autoStore.resetRunState"
        >
          重置
        </el-button>
      </div>
      <p class="execution-note">当前执行按钮用于前端动作反馈演示，现场接入后由机器人返回每一步的完成信号。</p>
    </div>

    <div class="execute-panel__right page-card">
      <header class="panel-header">
        <h3>3D 可视化 + 实时数据</h3>
        <div class="panel-header__actions">
          <span class="panel-header__hint">Foxglove · 暂未对接</span>
          <el-button type="primary" plain :icon="FullScreen" size="small" @click="autoStore.openSimulation">
            展开
          </el-button>
        </div>
      </header>
      <FoxgloveViewport
        tall
        title="执行态 Foxglove"
        subtitle="接入后在此展示机器人执行过程的 3D 场景与实时遥测数据"
      />
    </div>
  </div>
</template>

<style scoped>
.execute-panel {
  display: grid;
  grid-template-columns: minmax(380px, 480px) minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
}

.execute-panel__left,
.execute-panel__right {
  padding: 16px;
  display: flex;
  flex-direction: column;
  min-height: 560px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.panel-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.panel-header__hint {
  font-size: 12px;
  color: var(--text-secondary);
}

.panel-header__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.process-select {
  margin-bottom: 14px;
}

.process-select__label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.process-select__input {
  width: 100%;
}

.process-flow {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin-bottom: 14px;
}

.process-flow__title {
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.execution-progress {
  margin-bottom: 10px;
  padding: 10px 12px;
  border: 1px solid #ebeef5;
  background: #fafcff;
}

.execution-progress__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  color: var(--text-secondary);
  font-size: 12px;
}

.execution-progress__meta strong {
  color: var(--text-primary);
  font-size: 13px;
}

.execution-progress__current {
  margin: 7px 0 0;
  overflow: hidden;
  color: var(--text-regular);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.execution-note {
  margin: 8px 0 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.5;
}

.process-flow-table {
  width: 100%;
}

.process-flow-table :deep(.flow-row--current) {
  background-color: #ecf5ff !important;
}

.process-flow-table :deep(.flow-row--current td) {
  color: var(--primary-color);
  font-weight: 500;
}

.task-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  flex-shrink: 0;
}

.execute-panel__right :deep(.foxglove-viewport) {
  flex: 1;
  min-height: 0;
}

@media (max-width: 992px) {
  .execute-panel {
    grid-template-columns: 1fr;
  }

  .execute-panel__left,
  .execute-panel__right {
    min-height: auto;
  }

  .execute-panel__right :deep(.foxglove-viewport.tall) {
    min-height: 320px;
  }
}
</style>

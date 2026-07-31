<script setup lang="ts">
import { computed } from 'vue'
import { Bell, CircleCheck, CircleClose, Clock, DataAnalysis, MagicStick, RefreshRight, Warning } from '@element-plus/icons-vue'
import { useSchedulerStore } from '@/stores/scheduler'
import type { SchedulerQueueState, SchedulerSignalKind } from '@/types/scheduling'

const scheduler = useSchedulerStore()

const statusTagType = computed(() => ({
  idle: 'info',
  waiting: 'warning',
  executing: 'success',
  paused: 'warning',
  blocked: 'danger',
}[scheduler.systemStatus] as 'success' | 'warning' | 'danger' | 'info'))

const statusLabel = (state: SchedulerQueueState) => ({
  waiting: '等待中',
  planned: '已规划',
  executing: '执行中',
  paused: '已暂停',
  completed: '已完成',
  blocked: '已阻塞',
  cancelled: '已取消',
}[state])

const statusType = (state: SchedulerQueueState) => ({
  waiting: 'info',
  planned: 'primary',
  executing: 'success',
  paused: 'warning',
  completed: 'success',
  blocked: 'danger',
  cancelled: 'info',
}[state] as 'success' | 'warning' | 'danger' | 'info')

const lineStateLabel = (state: 'idle' | 'waiting-load' | 'processing' | 'ready-unload' | 'blocked') => ({
  idle: '空闲',
  'waiting-load': '待上料',
  processing: '分切中',
  'ready-unload': '待卸料',
  blocked: '阻塞',
}[state])

const signalKindLabel = (kind: SchedulerSignalKind) => ({
  'load-request': '上料请求',
  'line-ready': '完成信号',
  'camera-tube': '原料架相机',
  'camera-rack': '成品架相机',
}[kind])

const lineStateType = (state: 'idle' | 'waiting-load' | 'processing' | 'ready-unload' | 'blocked') => ({
  idle: 'info',
  'waiting-load': 'warning',
  processing: 'success',
  'ready-unload': 'danger',
  blocked: 'danger',
}[state] as 'success' | 'warning' | 'danger' | 'info')

const visibleTasks = computed(() => scheduler.taskQueue.slice(0, 8))
const visibleSignals = computed(() => scheduler.signalHistory.slice(0, 8))
const blockedTaskCount = computed(() => scheduler.taskQueue.filter((task) => task.state === 'blocked').length)

function formatTime(timestamp: string) {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '--:--:--'
  return date.toLocaleTimeString('zh-CN', { hour12: false })
}

function runScenario(scenario: 'single-load' | 'line-load' | 'single-unload' | 'line-unload' | 'one-rack') {
  if (scenario === 'single-load') {
    scheduler.setOperation('load')
    scheduler.simulateSingleLoadNeed()
    return
  }
  if (scenario === 'line-load') {
    scheduler.setOperation('load')
    scheduler.simulateLineNeedsLoad('12')
    return
  }
  if (scenario === 'single-unload') {
    scheduler.setOperation('unload')
    scheduler.simulateSingleReady()
    return
  }
  if (scenario === 'line-unload') {
    scheduler.setOperation('unload')
    scheduler.simulateLineReady('12')
    return
  }
  scheduler.setOperation('unload')
  scheduler.keepSingleMatchingTarget()
}
</script>

<template>
  <section class="operations page-card">
    <header class="operations__header">
      <div>
        <h3>调度运行台</h3>
        <p>集中查看现场信号、生产线状态和任务队列；地图与路径仍在下方单独展示。</p>
      </div>
      <div class="operations__header-tags">
        <el-tag :type="statusTagType" effect="light">{{ scheduler.systemStatusLabel }}</el-tag>
        <el-tag type="warning" effect="plain">仿真输入</el-tag>
      </div>
    </header>

    <div class="operations__metrics">
      <div class="metric">
        <span><Clock />当前状态</span>
        <strong>{{ scheduler.systemStatusLabel }}</strong>
        <small>{{ scheduler.paused ? '队列已暂停' : '调度器可接收新信号' }}</small>
      </div>
      <div class="metric">
        <span><DataAnalysis />待处理卷数</span>
        <strong>{{ scheduler.pendingRollCount }}</strong>
        <small>预计 {{ scheduler.pendingTripCount }} 趟</small>
      </div>
      <div class="metric">
        <span><CircleCheck />同规格资源</span>
        <strong>{{ scheduler.operation === 'load' ? scheduler.availableTubeCount : scheduler.availableRackCount }}</strong>
        <small>{{ scheduler.operation === 'load' ? '可用空筒' : '可用成品位' }}</small>
      </div>
      <div class="metric">
        <span><Warning />阻塞任务</span>
        <strong :class="{ 'metric__value--danger': blockedTaskCount > 0 }">{{ blockedTaskCount }}</strong>
        <small>最近 30 条任务记录</small>
      </div>
    </div>

    <div class="operations__scenario">
      <div class="section-heading">
        <div>
          <strong>快速仿真场景</strong>
          <span>只触发信号，不自动替代“立即规划”和“模拟任务完成”。</span>
        </div>
        <el-button size="small" :icon="RefreshRight" @click="scheduler.resetDemo">清空仿真状态</el-button>
      </div>
      <div class="scenario-buttons">
        <el-button size="small" plain :icon="MagicStick" @click="runScenario('single-load')">单工位上料</el-button>
        <el-button size="small" plain :icon="MagicStick" @click="runScenario('line-load')">12 线请求上料</el-button>
        <el-button size="small" plain :icon="MagicStick" @click="runScenario('single-unload')">单工位完成</el-button>
        <el-button size="small" plain :icon="MagicStick" @click="runScenario('line-unload')">12 线完成</el-button>
        <el-button size="small" plain :icon="MagicStick" @click="runScenario('one-rack')">只保留一个成品位</el-button>
      </div>
    </div>

    <div class="operations__columns">
      <section class="operations__block">
        <header class="section-heading">
          <div>
            <strong>生产线状态</strong>
            <span>按当前队列和现场信号计算</span>
          </div>
        </header>
        <div class="line-status-list">
          <div v-for="line in scheduler.lineStatuses" :key="line.line" class="line-status">
            <div class="line-status__main">
              <strong>{{ line.label }}</strong>
              <el-tag size="small" :type="lineStateType(line.state)" effect="light">{{ lineStateLabel(line.state) }}</el-tag>
            </div>
            <span>{{ line.detail }}</span>
            <b v-if="line.pending > 0">{{ line.pending }} 卷</b>
          </div>
        </div>
      </section>

      <section class="operations__block">
        <header class="section-heading">
          <div>
            <strong>最近信号</strong>
            <span>最新 {{ visibleSignals.length }} 条</span>
          </div>
          <Bell class="section-heading__icon" />
        </header>
        <div v-if="visibleSignals.length" class="signal-list">
          <div v-for="signal in visibleSignals" :key="signal.id" class="signal-row">
            <span class="signal-row__time">{{ formatTime(signal.timestamp) }}</span>
            <el-tag size="small" effect="plain">{{ signalKindLabel(signal.kind) }}</el-tag>
            <div class="signal-row__content">
              <strong>{{ signal.summary }}</strong>
              <small>{{ signal.source }} · {{ signal.detail }}</small>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无仿真信号" :image-size="48" />
      </section>
    </div>

    <section class="operations__block operations__queue">
      <header class="section-heading">
        <div>
          <strong>调度任务队列</strong>
          <span>保留最近 30 条规划结果，可追溯阻塞和取消原因</span>
        </div>
        <el-tag size="small" type="info" effect="plain">{{ scheduler.taskQueue.length }} 条记录</el-tag>
      </header>
      <el-table v-if="visibleTasks.length" :data="visibleTasks" size="small" stripe border>
        <el-table-column prop="title" label="任务" min-width="210" show-overflow-tooltip />
        <el-table-column label="作业" width="76" align="center">
          <template #default="{ row }">{{ row.operation === 'load' ? '上料' : '卸料' }}</template>
        </el-table-column>
        <el-table-column label="线别" width="68" align="center">
          <template #default="{ row }">{{ row.line ? `${row.line} 线` : '-' }}</template>
        </el-table-column>
        <el-table-column label="规格" width="86" align="center">
          <template #default="{ row }">{{ row.spec }} mm</template>
        </el-table-column>
        <el-table-column prop="rollCount" label="卷数" width="58" align="center" />
        <el-table-column label="状态" width="92" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="statusType(row.state)" effect="light">{{ statusLabel(row.state) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="说明" min-width="250" show-overflow-tooltip />
      </el-table>
      <el-empty v-else description="规划后任务会出现在这里" :image-size="52" />
    </section>

    <div class="operations__footnote">
      <CircleClose /> 当前状态和信号均来自前端仿真；接入 IO、相机和机器人协议后，应由设备反馈替换这些输入。
    </div>
  </section>
</template>

<style scoped>
.operations { padding: 16px; }
.operations__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 14px; }
.operations__header h3 { margin: 0 0 5px; font-size: 15px; }
.operations__header p { margin: 0; color: var(--text-secondary); font-size: 12px; }
.operations__header-tags { display: flex; gap: 8px; flex-shrink: 0; }
.operations__metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.metric { min-width: 0; padding: 11px 12px; border: 1px solid #ebeef5; background: #fafcff; }
.metric span { display: flex; align-items: center; gap: 5px; color: var(--text-secondary); font-size: 11px; }
.metric span :deep(svg) { width: 13px; height: 13px; }
.metric strong { display: block; margin-top: 5px; color: var(--text-primary); font-size: 18px; line-height: 1.2; }
.metric small { display: block; margin-top: 3px; overflow: hidden; color: var(--text-secondary); font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
.metric__value--danger { color: #f56c6c !important; }
.operations__scenario { margin-top: 12px; padding: 10px 12px; border: 1px solid #ebeef5; background: #fff; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 9px; }
.section-heading > div { min-width: 0; }
.section-heading strong { display: block; color: var(--text-primary); font-size: 13px; }
.section-heading span { display: block; margin-top: 2px; color: var(--text-secondary); font-size: 11px; }
.section-heading__icon { width: 16px; color: var(--text-secondary); }
.scenario-buttons { display: flex; flex-wrap: wrap; gap: 7px; }
.operations__columns { display: grid; grid-template-columns: minmax(250px, .8fr) minmax(0, 1.2fr); gap: 12px; margin-top: 12px; }
.operations__block { min-width: 0; padding: 12px; border: 1px solid #ebeef5; background: #fff; }
.line-status-list { display: grid; gap: 7px; }
.line-status { padding: 9px 10px; border: 1px solid #f0f2f5; background: #fafafa; }
.line-status__main { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.line-status__main strong { color: var(--text-primary); font-size: 13px; }
.line-status > span { display: block; margin-top: 4px; overflow: hidden; color: var(--text-secondary); font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
.line-status > b { display: block; margin-top: 4px; color: var(--text-regular); font-size: 11px; }
.signal-list { display: grid; gap: 3px; max-height: 157px; overflow: auto; }
.signal-row { display: grid; grid-template-columns: 62px 70px minmax(0, 1fr); align-items: center; gap: 6px; min-height: 36px; padding: 4px 0; border-bottom: 1px solid #f2f3f5; }
.signal-row:last-child { border-bottom: none; }
.signal-row__time { color: var(--text-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; }
.signal-row__content { min-width: 0; }
.signal-row__content strong, .signal-row__content small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.signal-row__content strong { color: var(--text-regular); font-size: 11px; font-weight: 500; }
.signal-row__content small { margin-top: 2px; color: var(--text-secondary); font-size: 10px; }
.operations__queue { margin-top: 12px; }
.operations__queue :deep(.el-table) { width: 100%; }
.operations__footnote { display: flex; align-items: center; gap: 5px; margin-top: 10px; color: var(--text-secondary); font-size: 11px; }
.operations__footnote :deep(svg) { width: 13px; color: #e6a23c; }

@media (max-width: 900px) {
  .operations__metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .operations__columns { grid-template-columns: 1fr; }
}

@media (max-width: 560px) {
  .operations { padding: 12px; }
  .operations__header { flex-direction: column; }
  .operations__header-tags { align-self: flex-start; }
  .operations__metrics { grid-template-columns: 1fr 1fr; }
  .metric { padding: 9px; }
  .scenario-buttons :deep(.el-button) { margin-left: 0; }
}
</style>

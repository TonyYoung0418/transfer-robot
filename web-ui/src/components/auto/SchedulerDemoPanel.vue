<script setup lang="ts">
import { computed } from 'vue'
import { RefreshRight, VideoPlay, VideoPause, MagicStick, CircleCheck, CircleClose } from '@element-plus/icons-vue'
import { mapStations, MAP_HEIGHT, MAP_WIDTH } from '@/mock/workflowMap'
import { useSchedulerStore } from '@/stores/scheduler'

const scheduler = useSchedulerStore()
const stationByLabel = computed(() => new Map(mapStations.map((station) => [station.label, station])))

function slotClass(label: string, type: 'slitter' | 'rack' | 'tube') {
  const slitter = scheduler.slitterSlots.find((slot) => slot.label === label)
  const rack = scheduler.rackSlots.find((slot) => slot.label === label)
  const tube = scheduler.tubeSlots.find((slot) => slot.label === label)
  return {
    [`station--${type}`]: true,
    'station--ready': slitter?.ready,
    'station--needs-load': scheduler.operation === 'load' && scheduler.loadTargets.includes(label),
    'station--processing': scheduler.loadedSlitters.includes(label) && !slitter?.ready,
    'station--tube-occupied': scheduler.operation === 'load' && tube?.occupied,
    'station--free': scheduler.operation === 'unload' && type === 'rack' && !rack?.occupied,
    'station--inactive':
      (scheduler.operation === 'load' && type === 'rack') ||
      (scheduler.operation === 'unload' && type === 'tube'),
    'station--occupied': scheduler.operation === 'unload' && rack?.occupied,
    'station--reserved': rack?.reserved || tube?.reserved || slitter?.reserved,
  }
}

function routePoints() {
  if (!scheduler.plan?.route.length) return ''
  return scheduler.plan.route
    .map((stop) => stationByLabel.value.get(stop.label))
    .filter(Boolean)
    .map((station) => `${station!.x + 22},${station!.y + 13}`)
    .join(' ')
}
</script>

<template>
  <section class="scheduler page-card">
    <header class="scheduler__header">
      <div>
        <h3>自动调度演示</h3>
        <p>模拟空筒上料和成品卸料，严格按长度匹配工位并自动生成双卷最短路径任务。</p>
      </div>
      <el-tag type="warning" effect="plain">仿真数据</el-tag>
    </header>

    <div class="operation-tabs" role="tablist" aria-label="调度作业类型">
      <button
        type="button"
        :class="{ active: scheduler.operation === 'load' }"
        @click="scheduler.setOperation('load')"
      >
        空筒上料
      </button>
      <button
        type="button"
        :class="{ active: scheduler.operation === 'unload' }"
        @click="scheduler.setOperation('unload')"
      >
        成品卸料
      </button>
    </div>

    <div class="scheduler__toolbar">
      <label>本批规格</label>
      <el-input-number v-model="scheduler.demoSpec" :min="1" :step="10" controls-position="right" />
      <span class="unit">mm</span>
      <span class="spec-status">
        严格匹配：空筒 {{ scheduler.matchingTubeCount }} · 分切机 {{ scheduler.matchingSlitterCount }} · 成品位 {{ scheduler.matchingRackCount }}
      </span>
      <template v-if="scheduler.operation === 'load'">
        <el-button type="warning" plain :icon="MagicStick" @click="scheduler.simulateLineNeedsLoad('12')">
          模拟 12 线 8 个工位需上料
        </el-button>
        <el-button type="warning" plain :icon="MagicStick" @click="scheduler.simulateLineNeedsLoad('11')">
          模拟 11 线 8 个工位需上料
        </el-button>
        <el-button plain :icon="MagicStick" @click="scheduler.simulateSingleLoadNeed">模拟单工位需上料</el-button>
      </template>
      <template v-else>
        <el-button type="warning" plain :icon="MagicStick" @click="scheduler.simulateLineReady('12')">
          模拟 12 线 8 个工位完成
        </el-button>
        <el-button type="warning" plain :icon="MagicStick" @click="scheduler.simulateLineReady('11')">
          模拟 11 线 8 个工位完成
        </el-button>
        <el-button plain :icon="MagicStick" @click="scheduler.simulateSingleReady">模拟单工位完成</el-button>
        <el-button plain @click="scheduler.keepSingleMatchingTarget">仅保留 1 个同规格空位</el-button>
      </template>
      <el-button type="primary" :icon="VideoPlay" @click="scheduler.generatePlan">立即规划</el-button>
      <el-button :icon="scheduler.paused ? VideoPlay : VideoPause" @click="scheduler.togglePaused">
        {{ scheduler.paused ? '恢复调度' : '暂停调度' }}
      </el-button>
      <el-button v-if="scheduler.plan" type="danger" plain :icon="CircleClose" @click="scheduler.cancelCurrentPlan">
        取消当前规划
      </el-button>
      <el-button :icon="RefreshRight" @click="scheduler.resetDemo">重置</el-button>
    </div>

    <div class="queue-summary">
      <div><span>{{ scheduler.operation === 'load' ? '待上空筒工位' : '待卸成品卷' }}</span><strong>{{ scheduler.pendingRollCount }}</strong></div>
      <div><span>预计剩余趟数</span><strong>{{ scheduler.pendingTripCount }}</strong></div>
      <div><span>已完成趟数</span><strong>{{ scheduler.completedTrips }}</strong></div>
      <div><span>单趟载量</span><strong>2 <small>卷</small></strong></div>
      <div class="queue-current">
        <span>{{ scheduler.operation === 'load' ? '当前上料线' : '当前卸料线' }}</span>
        <strong v-if="scheduler.operation === 'load' ? scheduler.activeLoadLine : scheduler.activeUnloadLine">
          {{ scheduler.operation === 'load' ? scheduler.activeLoadLine : scheduler.activeUnloadLine }} 线
          <small>剩 {{ scheduler.operation === 'load' ? scheduler.activeLoadRollCount : scheduler.activeUnloadRollCount }} 卷</small>
        </strong>
        <strong v-else>-</strong>
        <em v-if="(scheduler.operation === 'load' ? scheduler.loadLineQueue : scheduler.unloadLineQueue).length > 1">
          后续：{{ (scheduler.operation === 'load' ? scheduler.loadLineQueue : scheduler.unloadLineQueue).slice(1).join('、') }} 线
        </em>
      </div>
    </div>

    <div class="scheduler__content">
      <div class="map-wrap">
        <div class="legend">
          <span><i class="legend__dot legend__dot--tube" />原料架有空筒</span>
          <span><i class="legend__dot legend__dot--needs-load" />分切机待上料</span>
          <span><i class="legend__dot legend__dot--processing" />分切机已上料/工作中</span>
          <span><i class="legend__dot legend__dot--ready" />分切机待卸料</span>
          <span><i class="legend__dot legend__dot--free" />成品架空位</span>
          <span><i class="legend__dot legend__dot--occupied" />成品架已占用</span>
          <span><i class="legend__dot legend__dot--reserved" />已选中</span>
          <span><i class="legend__dot legend__dot--inactive" />当前流程不参与</span>
        </div>
        <div class="site-map" :style="{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }">
          <svg class="route-layer" :viewBox="`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`" preserveAspectRatio="none">
            <polyline v-if="routePoints()" :points="routePoints()" />
          </svg>
          <div
            v-for="station in mapStations"
            :key="station.id"
            class="station"
            :class="slotClass(station.label, station.type)"
            :style="{ left: `${station.x / MAP_WIDTH * 100}%`, top: `${station.y / MAP_HEIGHT * 100}%` }"
          >
            {{ station.label }}
          </div>
        </div>
      </div>

      <aside class="decision">
        <template v-if="scheduler.plan">
          <div class="decision__status" :class="`decision__status--${scheduler.plan.state}`">
            <strong>{{ scheduler.plan.title }}</strong>
            <span>{{ scheduler.plan.reason }}</span>
          </div>
          <dl>
            <dt>规格</dt><dd>{{ scheduler.plan.spec }} mm</dd>
            <dt>{{ scheduler.plan.operation === 'load' ? '取空筒位' : '取成品位' }}</dt><dd>{{ scheduler.plan.sourceLabels.join('、') || '-' }}</dd>
            <dt>{{ scheduler.plan.operation === 'load' ? '上料工位' : '放成品位' }}</dt><dd>{{ scheduler.plan.targetLabels.join('、') || '-' }}</dd>
            <dt>路径代价</dt><dd>{{ scheduler.plan.distance || '-' }} 地图单位</dd>
          </dl>
          <div v-if="scheduler.plan.route.length" class="route-steps">
            <span v-for="(stop, index) in scheduler.plan.route" :key="`${stop.label}-${index}`">
              <b>{{ index + 1 }}</b>{{ stop.action === 'pick' ? '取' : (scheduler.plan.operation === 'load' ? '上' : '放') }} {{ stop.label }}
            </span>
          </div>
          <el-button
            v-if="scheduler.plan.state === 'ready'"
            type="success"
            :icon="CircleCheck"
            :disabled="scheduler.paused"
            @click="scheduler.completePlan"
          >
            模拟任务完成
          </el-button>
        </template>
        <el-empty v-else :description="scheduler.operation === 'load' ? '等待分切机上料请求' : '等待分切机完成信号'" :image-size="72" />

        <div class="event-log">
          <strong>调度日志</strong>
          <p v-for="(entry, index) in scheduler.eventLog" :key="index">{{ entry }}</p>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.scheduler { padding: 16px; }
.scheduler__header { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; margin-bottom: 14px; }
.scheduler__header h3 { margin: 0 0 5px; font-size: 15px; }
.scheduler__header p { margin: 0; color: var(--text-secondary); font-size: 12px; }
.operation-tabs { display: inline-flex; border: 1px solid #dcdfe6; margin-bottom: 12px; }
.operation-tabs button { height: 32px; padding: 0 14px; border: none; border-right: 1px solid #dcdfe6; background: #fff; color: var(--text-regular); font-size: 13px; cursor: pointer; }
.operation-tabs button:last-child { border-right: none; }
.operation-tabs button.active { background: var(--primary-color); color: #fff; }
.scheduler__toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px; background: #f7f8fa; border: 1px solid #ebeef5; }
.scheduler__toolbar label { font-size: 13px; font-weight: 600; }
.scheduler__toolbar :deep(.el-input-number) { width: 128px; }
.unit { margin-left: -4px; color: var(--text-secondary); font-size: 12px; }
.spec-status { padding: 4px 8px; border: 1px solid #dcdfe6; background: #fff; color: var(--text-secondary); font-size: 11px; }
.scheduler__content { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(280px, .8fr); gap: 14px; margin-top: 14px; }
.queue-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1px; margin-top: 10px; border: 1px solid #ebeef5; background: #ebeef5; }
.queue-summary div { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; padding: 9px 12px; background: #fff; }
.queue-summary span { color: var(--text-secondary); font-size: 12px; }
.queue-summary strong { color: var(--text-primary); font-size: 18px; }
.queue-summary small { font-size: 11px; font-weight: 400; }
.queue-current { position: relative; }
.queue-current em { position: absolute; right: 10px; bottom: 7px; max-width: calc(100% - 20px); overflow: hidden; color: var(--text-secondary); font-size: 10px; font-style: normal; text-overflow: ellipsis; white-space: nowrap; }
.map-wrap { min-width: 0; border: 1px solid #dcdfe6; background: #fafcff; }
.legend { display: flex; flex-wrap: wrap; gap: 14px; padding: 9px 12px; border-bottom: 1px solid #ebeef5; font-size: 12px; color: var(--text-secondary); }
.legend span { display: inline-flex; align-items: center; gap: 5px; }
.legend__dot { width: 9px; height: 9px; border-radius: 50%; background: #fff; border: 2px solid #67c23a; }
.legend__dot--ready { background: #f56c6c; border-color: #f56c6c; }
.legend__dot--tube { background: #13c2c2; border-color: #13c2c2; }
.legend__dot--needs-load { background: #e6a23c; border-color: #e6a23c; }
.legend__dot--processing { background: #67c23a; border-color: #67c23a; }
.legend__dot--occupied { background: #909399; border-color: #909399; }
.legend__dot--reserved { background: #409eff; border-color: #409eff; }
.legend__dot--inactive { background: #f5f7fa; border-color: #dcdfe6; }
.site-map { position: relative; width: 100%; overflow: hidden; background-image: linear-gradient(#edf1f7 1px, transparent 1px), linear-gradient(90deg, #edf1f7 1px, transparent 1px); background-size: 24px 24px; }
.station { position: absolute; z-index: 2; display: grid; place-items: center; width: 44px; height: 26px; transform: translate(-1px, -1px); border: 1px solid #b8c2d1; background: #fff; color: #606266; font-size: 10px; box-sizing: border-box; }
.station--slitter { width: 48px; border-color: #8fc4ff; background: #ecf5ff; }
.station--tube { border-color: #73d8d6; background: #ecfbfb; }
.station--rack { border-color: #e9b45f; background: #fdf6ec; }
.station--inactive { border-color: #dcdfe6; background: #f5f7fa; color: #a8abb2; }
.station--free { border-color: #67c23a; background: #fff; color: #3d8c23; }
.station--free::before { content: ''; position: absolute; top: 3px; right: 3px; width: 7px; height: 7px; border: 2px solid #67c23a; border-radius: 50%; box-sizing: border-box; }
.station--ready { color: #fff; border-color: #f56c6c; background: #f56c6c; font-weight: 700; }
.station--needs-load { color: #fff; border-color: #e6a23c; background: #e6a23c; font-weight: 700; }
.station--processing { color: #fff; border-color: #67c23a; background: #67c23a; }
.station--tube-occupied { border-color: #13c2c2; background: #dff8f7; color: #087d79; font-weight: 600; }
.station--occupied { color: #fff; border-color: #909399; background: #909399; }
.station--reserved { color: #fff; border-color: #409eff; background: #409eff; box-shadow: 0 0 0 3px rgb(64 158 255 / 18%); }
.station--reserved::before,
.station--occupied::before { display: none; }
.route-layer { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; pointer-events: none; }
.route-layer polyline { fill: none; stroke: #409eff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 8 6; }
.decision { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 14px; border: 1px solid #dcdfe6; }
.decision__status { display: flex; flex-direction: column; gap: 5px; padding: 12px; border-left: 3px solid #67c23a; background: #f0f9eb; }
.decision__status--blocked { border-color: #e6a23c; background: #fdf6ec; }
.decision__status span { font-size: 12px; line-height: 1.55; color: var(--text-secondary); }
.decision dl { display: grid; grid-template-columns: 72px 1fr; gap: 8px; margin: 0; font-size: 13px; }
.decision dt { color: var(--text-secondary); }
.decision dd { margin: 0; color: var(--text-primary); font-weight: 500; overflow-wrap: anywhere; }
.route-steps { display: flex; flex-direction: column; gap: 6px; }
.route-steps span { display: flex; align-items: center; gap: 7px; padding: 6px 8px; background: #f5f7fa; font-size: 12px; }
.route-steps b { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: #409eff; color: #fff; font-size: 10px; }
.event-log { margin-top: auto; padding-top: 12px; border-top: 1px solid #ebeef5; }
.event-log strong { font-size: 13px; }
.event-log p { margin: 7px 0 0; color: var(--text-secondary); font-size: 11px; line-height: 1.45; }
@media (max-width: 992px) { .scheduler__content { grid-template-columns: 1fr; } .queue-summary { grid-template-columns: repeat(2, 1fr); } }
</style>

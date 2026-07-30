<script setup lang="ts">
import type { SimulationParams } from '@/types/telemetry'

const params = defineModel<SimulationParams>({ required: true })
</script>

<template>
  <div class="sim-params">
    <div class="sim-params__head">
      <h4>仿真参数设置</h4>
      <span class="sim-params__hint">占位参数，后续对接真实仿真引擎</span>
    </div>
    <el-form label-width="108px" label-position="left" size="small" class="sim-params__form">
      <div class="sim-params__grid">
        <el-form-item label="仿真倍速">
          <el-slider
            v-model="params.playbackSpeed"
            :min="0.5"
            :max="2"
            :step="0.1"
            show-input
            :show-input-controls="false"
          />
        </el-form-item>
        <el-form-item label="碰撞检测">
          <el-switch v-model="params.collisionEnabled" />
        </el-form-item>
        <el-form-item label="AGV 最大速度">
          <el-input-number v-model="params.agvMaxSpeed" :min="0.2" :max="2" :step="0.1" :controls="false" />
          <span class="sim-params__unit">m/s</span>
        </el-form-item>
        <el-form-item label="机械臂安全间距">
          <el-input-number v-model="params.armSafetyGap" :min="20" :max="200" :step="5" :controls="false" />
          <span class="sim-params__unit">mm</span>
        </el-form-item>
        <el-form-item label="场景刷新率">
          <el-select v-model="params.refreshRate" style="width: 100%">
            <el-option label="15 Hz" :value="15" />
            <el-option label="30 Hz" :value="30" />
            <el-option label="60 Hz" :value="60" />
          </el-select>
        </el-form-item>
      </div>
    </el-form>
  </div>
</template>

<style scoped>
.sim-params {
  padding-top: 4px;
}

.sim-params__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.sim-params__head h4 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.sim-params__hint {
  font-size: 11px;
  color: var(--text-secondary);
}

.sim-params__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.sim-params__form :deep(.el-form-item) {
  margin-bottom: 10px;
}

.sim-params__unit {
  margin-left: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

@media (max-width: 768px) {
  .sim-params__grid {
    grid-template-columns: 1fr;
  }
}
</style>

<script setup lang="ts">
import { useUserBomStore } from '@/stores/userBom'

const userBomStore = useUserBomStore()
const security = userBomStore.bom.security
</script>

<template>
  <div class="security-panel">
    <div class="security-panel__intro">
      <p>安防与设备相关参数标注在机器人本体示意位置，便于理解生效范围。</p>
    </div>

    <div class="robot-schematic">
      <div class="robot-schematic__top">
        <div class="param-card">
          <div class="param-card__title">全局安防</div>
          <el-form-item label="全局安防开关">
            <el-switch
              :model-value="security.globalSecurityEnabled"
              @update:model-value="userBomStore.updateSecurity({ globalSecurityEnabled: $event })"
            />
          </el-form-item>
        </div>
      </div>

      <div class="robot-schematic__center">
        <div class="body-param">
          <div class="param-card">
            <div class="param-card__title">本体安防</div>
            <el-form-item label="本体安防开关">
              <el-switch
                :model-value="security.bodySecurityEnabled"
                @update:model-value="userBomStore.updateSecurity({ bodySecurityEnabled: $event })"
              />
            </el-form-item>
            <el-form-item label="检测距离 (cm)">
              <el-input-number
                :model-value="security.bodyDetectionDistance ?? undefined"
                :controls="false"
                class="full-width"
                @update:model-value="userBomStore.updateSecurity({ bodyDetectionDistance: $event ?? null })"
              />
            </el-form-item>
          </div>
          <span class="param-anchor param-anchor--down">↓ 本体</span>
        </div>

        <div class="robot-figure">
          <div class="robot-arm robot-arm--left">
            <span>左臂</span>
          </div>
          <div class="robot-body__core">
            <span class="robot-label">本体</span>
          </div>
          <div class="robot-arm-block">
            <div class="robot-arm robot-arm--right">
              <span>右臂</span>
            </div>
            <div class="arm-param">
              <span class="param-anchor param-anchor--left">机械臂 →</span>
              <div class="param-card">
                <div class="param-card__title">机械臂</div>
                <el-form-item label="碰撞等级">
                  <el-input-number
                    :model-value="security.armCollisionLevel ?? undefined"
                    :min="1"
                    :max="5"
                    :controls="false"
                    class="full-width"
                    @update:model-value="userBomStore.updateSecurity({ armCollisionLevel: $event ?? null })"
                  />
                </el-form-item>
              </div>
            </div>
          </div>
        </div>

        <div class="robot-body__chassis">
          <span class="robot-label">AGV 底盘</span>
        </div>
      </div>

      <div class="robot-schematic__bottom">
        <div class="param-card">
          <div class="param-card__title">AGV 接近停止</div>
          <el-form-item label="停止距离 (mm)">
            <el-input-number
              :model-value="security.agvStopDistance ?? undefined"
              :controls="false"
              class="full-width"
              @update:model-value="userBomStore.updateSecurity({ agvStopDistance: $event ?? null })"
            />
          </el-form-item>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.security-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.security-panel__intro p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.robot-schematic {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-height: 460px;
  padding: 24px;
  border: 1px solid #dcdfe6;
  border-radius: 10px;
  background: linear-gradient(180deg, #1a2332 0%, #243044 100%);
}

.robot-schematic__top,
.robot-schematic__bottom {
  display: flex;
}

.robot-schematic__bottom {
  justify-content: flex-end;
}

.robot-schematic__center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.body-param {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.robot-figure {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 24px;
}

.robot-arm-block {
  display: flex;
  align-items: flex-end;
  gap: 16px;
}

.arm-param {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 24px;
}

.robot-body__chassis {
  width: 280px;
  height: 48px;
  border-radius: 10px;
  background: linear-gradient(180deg, #4a5568, #2d3748);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.robot-body__core {
  width: 100px;
  height: 120px;
  border-radius: 12px;
  background: linear-gradient(180deg, #5a6578, #3d4654);
  display: flex;
  align-items: center;
  justify-content: center;
}

.robot-arm {
  width: 36px;
  height: 140px;
  border-radius: 18px;
  background: linear-gradient(180deg, #718096, #4a5568);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 8px;
  flex-shrink: 0;
}

.robot-arm span,
.robot-label {
  font-size: 11px;
  color: #cbd5e0;
}

.param-anchor {
  font-size: 11px;
  color: #a0aec0;
  white-space: nowrap;
}

.param-card {
  padding: 12px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  min-width: 180px;
}

.param-card__title {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--primary-color);
}

.param-card :deep(.el-form-item) {
  margin-bottom: 8px;
}

.param-card :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}

.param-card :deep(.el-form-item__label) {
  font-size: 12px;
  color: var(--text-regular);
}

.full-width {
  width: 100%;
}

@media (max-width: 900px) {
  .robot-figure {
    flex-direction: column;
    align-items: center;
  }

  .robot-arm-block {
    flex-direction: column;
    align-items: center;
  }

  .arm-param {
    flex-direction: column;
    padding-bottom: 0;
  }

  .param-anchor--left {
    display: none;
  }
}
</style>

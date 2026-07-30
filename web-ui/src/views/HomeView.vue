<script setup lang="ts">
import { Monitor, Memo } from '@element-plus/icons-vue'
import RobotPlaceholder from '@/components/RobotPlaceholder.vue'

const PROJECT_INTRO =
  '双臂搬运机器人是锂膜分切生产环节的核心自动化设备，主要应用于锂膜分切后的满卷下料、空卷上料全流程搬运作业，适配锂电生产中锂膜分切机与缓存架之间的物料转运需求，替代人工完成高强度搬运任务，保障生产连续性'
</script>

<template>
  <div class="home-view">
    <el-row class="home-row" :gutter="16">
      <el-col class="home-col" :xs="24" :sm="24" :md="24" :lg="16" :xl="17">
        <div class="page-card vision-card">
          <div class="card-header">
            <div class="card-header__title">
              <el-icon><Monitor /></el-icon>
              <span>机器人模型区</span>
            </div>
          </div>
          <div class="vision-body">
            <RobotPlaceholder />
          </div>
        </div>
      </el-col>

      <el-col class="home-col" :xs="24" :sm="24" :md="24" :lg="8" :xl="7">
        <div class="page-card info-card">
          <div class="card-header">
            <div class="card-header__title">
              <el-icon><Memo /></el-icon>
              <span>重要信息摘要</span>
            </div>
          </div>

          <p class="project-intro">{{ PROJECT_INTRO }}</p>

          <div class="info-card__placeholder" />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.home-view {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.home-row {
  flex: 1;
  min-height: 0;
  height: 100%;
  align-items: stretch;
}

.home-col {
  height: 100%;
}

.home-row :deep(.el-col) {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.vision-card,
.info-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 16px;
}

.vision-body {
  flex: 1;
  min-height: 0;
  display: flex;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  margin-bottom: 12px;
}

.card-header__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.project-intro {
  flex-shrink: 0;
  margin: 0;
  padding: 12px 14px;
  border-radius: 8px;
  background: #f5f9ff;
  border: 1px solid #e1effe;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-regular);
  text-align: justify;
}

.info-card__placeholder {
  flex: 1;
  min-height: 0;
  margin-top: 16px;
}

@media (max-width: 992px) {
  .home-view {
    min-height: calc(100vh - var(--layout-header-height) - 86px);
  }

  .home-col + .home-col {
    margin-top: 16px;
  }

  .home-row :deep(.el-col) {
    min-height: 360px;
  }
}
</style>

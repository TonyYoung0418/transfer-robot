<script setup lang="ts">
import { computed } from 'vue'
import { Search, RefreshRight, Document, WarningFilled, CircleCloseFilled } from '@element-plus/icons-vue'
import LogStatusTag from '@/components/LogStatusTag.vue'
import { LOG_LEVEL_LABELS } from '@/constants/labels'
import { useLogsStore } from '@/stores/logs'
import type { LogLevel } from '@/types/log'

const logsStore = useLogsStore()

const levelOptions = computed(() =>
  Object.entries(LOG_LEVEL_LABELS).map(([value, label]) => ({ value, label })),
)

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function handleReset() {
  logsStore.resetFilters()
}
</script>

<template>
  <div class="logs-view">
    <el-row :gutter="16" class="stats-row">
      <el-col :xs="24" :sm="8">
        <div class="stat-card">
          <div class="stat-card__icon total">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-card__content">
            <span class="stat-label">日志总数</span>
            <span class="stat-value">{{ logsStore.stats.total }}</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="8">
        <div class="stat-card">
          <div class="stat-card__icon warning">
            <el-icon><WarningFilled /></el-icon>
          </div>
          <div class="stat-card__content">
            <span class="stat-label">含告警</span>
            <span class="stat-value warning">{{ logsStore.stats.warning }}</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="8">
        <div class="stat-card">
          <div class="stat-card__icon error">
            <el-icon><CircleCloseFilled /></el-icon>
          </div>
          <div class="stat-card__content">
            <span class="stat-label">含错误</span>
            <span class="stat-value error">{{ logsStore.stats.error }}</span>
          </div>
        </div>
      </el-col>
    </el-row>

    <div class="page-card filter-card">
      <el-form :inline="true" class="filter-form" @submit.prevent>
        <el-form-item label="响应/状态">
          <el-select
            v-model="logsStore.levelFilter"
            placeholder="全部状态"
            clearable
            class="filter-select filter-select--sm"
          >
            <el-option
              v-for="item in levelOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value as LogLevel"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="关键词">
          <el-input
            v-model="logsStore.keyword"
            placeholder="搜索操作人、设备功能、状态"
            :prefix-icon="Search"
            clearable
            class="filter-input"
          />
        </el-form-item>

        <el-form-item>
          <el-button :icon="RefreshRight" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="page-card table-card">
      <el-table
        class="logs-table"
        :data="logsStore.paginatedLogs"
        stripe
        border
        style="width: 100%"
        empty-text="暂无日志记录"
        :header-cell-style="{ background: '#fafafa', color: '#606266', fontWeight: 600 }"
      >
        <el-table-column label="时间" min-width="168" align="center" header-align="center">
          <template #default="{ row }">
            <span class="time-cell">{{ formatTime(row.timestamp) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          label="用户操作"
          min-width="120"
          align="center"
          header-align="center"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span class="log-cell__text">{{ row.userOperation }}</span>
          </template>
        </el-table-column>

        <el-table-column
          label="设备执行"
          min-width="120"
          align="center"
          header-align="center"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span class="log-cell__text">{{ row.deviceExecution }}</span>
          </template>
        </el-table-column>

        <el-table-column label="功能响应" min-width="120" align="center" header-align="center">
          <template #default="{ row }">
            <LogStatusTag :level="row.functionResponse" />
          </template>
        </el-table-column>

        <el-table-column
          label="设备及传感器状态"
          min-width="150"
          align="center"
          header-align="center"
        >
          <template #default="{ row }">
            <LogStatusTag :level="row.deviceStatus" />
          </template>
        </el-table-column>
      </el-table>

      <div class="table-footer">
        <el-pagination
          v-model:current-page="logsStore.currentPage"
          v-model:page-size="logsStore.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="logsStore.filteredLogs.length"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="logsStore.setPageSize"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.logs-view {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stats-row .el-col {
  margin-bottom: 0;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  background: #fff;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.stat-card__icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 20px;
}

.stat-card__icon.total {
  background: #ecf5ff;
  color: #409eff;
}

.stat-card__icon.warning {
  background: #fdf6ec;
  color: #e6a23c;
}

.stat-card__icon.error {
  background: #fef0f0;
  color: #f56c6c;
}

.stat-card__content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.2;
}

.stat-value.warning {
  color: #e6a23c;
}

.stat-value.error {
  color: #f56c6c;
}

.filter-card {
  padding: 16px 20px 0;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 0;
}

.filter-select--sm {
  width: 130px;
}

.filter-input {
  width: 280px;
}

.table-card {
  padding: 0;
  overflow-x: auto;
}

.logs-table {
  min-width: 100%;
}

.logs-table :deep(.el-table__cell) {
  padding: 12px 8px;
}

.logs-table :deep(.el-table__header .cell) {
  white-space: nowrap;
  line-height: 1.5;
}

.logs-table :deep(.cell) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.time-cell {
  font-size: 13px;
  color: var(--text-regular);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.log-cell__text {
  font-size: 13px;
  color: var(--text-primary);
}

.table-footer {
  display: flex;
  justify-content: flex-end;
  padding: 12px 16px;
  border-top: 1px solid #f0f2f5;
  background: #fafafa;
}

@media (max-width: 768px) {
  .stats-row .el-col:not(:last-child) {
    margin-bottom: 12px;
  }

  .filter-select--sm,
  .filter-input {
    width: 100%;
  }

  .filter-form :deep(.el-form-item) {
    width: 100%;
    margin-right: 0;
  }

  .table-footer {
    justify-content: center;
  }

  .table-footer :deep(.el-pagination) {
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>

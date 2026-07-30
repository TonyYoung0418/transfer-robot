<script setup lang="ts">
import { computed } from 'vue'
import { EditPen, RefreshRight, Search } from '@element-plus/icons-vue'
import DeviceParamEditDialog from '@/components/settings/DeviceParamEditDialog.vue'
import {
  DEVICE_PARAM_COLUMNS,
  DEVICE_PARAM_SOURCE,
  STATION_CATEGORY_LABELS,
} from '@/constants/settings'
import { useSettingsStore } from '@/stores/settings'
import type { StationCategory } from '@/types/settings'

const settingsStore = useSettingsStore()

const categoryOptions = computed(() =>
  Object.entries(STATION_CATEGORY_LABELS).map(([value, label]) => ({
    value: value as StationCategory,
    label,
  })),
)

function formatCell(_row: unknown, _col: unknown, value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  return value
}

function categoryTagType(category: StationCategory) {
  const map: Record<StationCategory, 'info' | 'success' | 'primary' | 'warning'> = {
    charge: 'info',
    prepare: 'info',
    tube: 'success',
    slitter: 'primary',
    rack: 'warning',
    other: 'info',
  }
  return map[category]
}
</script>

<template>
  <div class="device-params">
    <div class="device-params__intro page-card">
      <div>
        <h3>设备参数</h3>
        <p>
          部署配置项，用于工位坐标、AGV 导航点、机械臂位姿等参数维护。数据来源：
          <code>{{ DEVICE_PARAM_SOURCE }}</code>
        </p>
      </div>
      <el-tag v-if="settingsStore.hasLocalChanges" type="warning" effect="plain">已有本地修改</el-tag>
    </div>

    <div class="page-card filter-card">
      <el-form :inline="true" class="filter-form" @submit.prevent>
        <el-form-item label="关键字">
          <el-input
            v-model="settingsStore.filters.keyword"
            placeholder="工位名称 / ID / 导航点"
            clearable
            :prefix-icon="Search"
            class="filter-input"
          />
        </el-form-item>
        <el-form-item label="工位类型">
          <el-select v-model="settingsStore.filters.category" class="filter-select">
            <el-option label="全部类型" value="all" />
            <el-option
              v-for="item in categoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="区域">
          <el-select v-model="settingsStore.filters.area" class="filter-select filter-select--sm">
            <el-option label="全部" value="all" />
            <el-option label="区域 0" :value="0" />
            <el-option label="区域 1" :value="1" />
            <el-option label="区域 2" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button :icon="RefreshRight" @click="settingsStore.resetFilters">重置筛选</el-button>
          <el-button type="warning" plain @click="settingsStore.resetToDefault">恢复默认</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="page-card table-card">
      <el-table
        :data="settingsStore.filteredDeviceParams"
        stripe
        border
        size="small"
        height="520"
        class="params-table"
      >
        <el-table-column label="类型" width="92" fixed="left">
          <template #default="{ row }">
            <el-tag
              size="small"
              :type="categoryTagType(settingsStore.inferCategory(row.name))"
              effect="plain"
            >
              {{ STATION_CATEGORY_LABELS[settingsStore.inferCategory(row.name)] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          v-for="col in DEVICE_PARAM_COLUMNS"
          :key="col.prop"
          :prop="col.prop"
          :label="col.label"
          :width="col.width"
          :min-width="col.minWidth"
          :fixed="col.fixed"
          :formatter="formatCell"
          show-overflow-tooltip
        />
        <el-table-column label="操作" width="80" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" :icon="EditPen" @click="settingsStore.openEdit(row)" />
          </template>
        </el-table-column>
      </el-table>
      <div class="table-footer">
        共 {{ settingsStore.filteredDeviceParams.length }} 条 / 总计 {{ settingsStore.deviceParams.length }} 条
      </div>
    </div>

    <DeviceParamEditDialog
      v-if="settingsStore.editingRecord"
      :record="settingsStore.editingRecord"
      @save="settingsStore.saveEdit"
    />
  </div>
</template>

<style scoped>
.device-params {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.device-params__intro {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;
}

.device-params__intro h3 {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 600;
}

.device-params__intro p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.device-params__intro code {
  padding: 1px 6px;
  border-radius: 4px;
  background: #f4f4f5;
  font-size: 12px;
}

.filter-card {
  padding: 16px 16px 4px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.filter-input {
  width: 220px;
}

.filter-select {
  width: 140px;
}

.filter-select--sm {
  width: 110px;
}

.table-card {
  padding: 16px;
}

.table-footer {
  margin-top: 10px;
  font-size: 12px;
  color: var(--text-secondary);
  text-align: right;
}
</style>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { Lock, Setting, List } from '@element-plus/icons-vue'
import DeviceParamsPanel from '@/components/settings/DeviceParamsPanel.vue'
import UserBomPanel from '@/components/settings/UserBomPanel.vue'
import { SETTINGS_TAB_LABELS } from '@/constants/settings'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import type { SettingsTab } from '@/types/settings'

const authStore = useAuthStore()
const settingsStore = useSettingsStore()

const isAdmin = computed(() => authStore.user?.role === 'admin')

const tabs = computed(() => {
  const items: { key: SettingsTab; label: string; icon: typeof Setting; adminOnly?: boolean }[] = [
    { key: 'user-bom', label: SETTINGS_TAB_LABELS['user-bom'], icon: List },
  ]
  if (isAdmin.value) {
    items.unshift({
      key: 'device-params',
      label: SETTINGS_TAB_LABELS['device-params'],
      icon: Setting,
      adminOnly: true,
    })
  }
  return items
})

watch(
  isAdmin,
  (admin) => {
    if (!admin && settingsStore.activeTab === 'device-params') {
      settingsStore.activeTab = 'user-bom'
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="settings-view">
    <div class="settings-tabs page-card">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="settings-tab"
        :class="{ active: settingsStore.activeTab === tab.key }"
        @click="settingsStore.activeTab = tab.key"
      >
        <el-icon><component :is="tab.icon" /></el-icon>
        {{ tab.label }}
        <el-tag v-if="tab.adminOnly" size="small" type="warning" effect="plain">部署</el-tag>
      </button>
    </div>

    <DeviceParamsPanel v-if="settingsStore.activeTab === 'device-params' && isAdmin" />

    <div v-else-if="settingsStore.activeTab === 'device-params' && !isAdmin" class="page-card access-denied">
      <el-icon :size="48" color="#e6a23c"><Lock /></el-icon>
      <h3>无访问权限</h3>
      <p>设备参数为部署配置项，仅管理员可查看与修改。</p>
    </div>

    <UserBomPanel v-else />
  </div>
</template>

<style scoped>
.settings-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.settings-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px;
}

.settings-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background: transparent;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-regular);
  cursor: pointer;
  transition: all 0.2s;
}

.settings-tab:hover {
  color: var(--primary-color);
  background: #f5f9ff;
}

.settings-tab.active {
  color: #fff;
  background: var(--primary-color);
}

.access-denied {
  min-height: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
  color: var(--text-secondary);
}

.access-denied h3 {
  margin: 0;
  color: var(--text-primary);
}

.access-denied p {
  margin: 0;
  font-size: 13px;
}
</style>

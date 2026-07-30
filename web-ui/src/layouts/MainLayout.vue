<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  House,
  Operation,
  SetUp,
  Document,
  Setting,
  Fold,
  Expand,
  ArrowDown,
  Warning,
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useDashboardStore } from '@/stores/dashboard'
import { useLayoutStore } from '@/stores/layout'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const layoutStore = useLayoutStore()
const dashboardStore = useDashboardStore()

layoutStore.activeAlarms = dashboardStore.summary.activeAlarms

const menuItems = [
  { path: '/', label: '首页', icon: House },
  { path: '/auto', label: '自动模式', icon: SetUp },
  { path: '/manual', label: '手动模式', icon: Operation },
  { path: '/logs', label: '日志', icon: Document },
  { path: '/settings', label: '设置', icon: Setting },
]

const activeMenu = computed(() => route.path)
const asideWidth = computed(() =>
  layoutStore.sidebarCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
)

const roleSubtitle = computed(() =>
  authStore.user?.role === 'admin' ? '全功能模块' : '基础操作模块',
)

function handleLogout() {
  authStore.logout()
  router.push('/login')
}

function handleMenuSelect() {
  if (layoutStore.isMobile) {
    layoutStore.sidebarCollapsed = true
  }
}

function updateViewport() {
  layoutStore.setMobile(window.innerWidth < 992)
}

onMounted(() => {
  updateViewport()
  window.addEventListener('resize', updateViewport)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateViewport)
})
</script>

<template>
  <el-container class="main-layout">
    <div
      v-if="layoutStore.isMobile && !layoutStore.sidebarCollapsed"
      class="sidebar-mask"
      @click="layoutStore.sidebarCollapsed = true"
    />

    <el-aside :width="asideWidth" class="sidebar" :class="{ collapsed: layoutStore.sidebarCollapsed }">
      <div class="sidebar-brand">
        <div class="sidebar-brand__icon">
          <el-icon :size="16"><Operation /></el-icon>
        </div>
        <div v-show="!layoutStore.sidebarCollapsed" class="sidebar-brand__text">
          <div class="sidebar-brand__title">{{ authStore.user?.displayName }}</div>
          <div class="sidebar-brand__subtitle">{{ roleSubtitle }}</div>
        </div>
      </div>

      <el-menu
        :default-active="activeMenu"
        :collapse="layoutStore.sidebarCollapsed"
        router
        class="sidebar-menu"
        @select="handleMenuSelect"
      >
        <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <template #title>{{ item.label }}</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container
      class="main-container"
      :class="{ 'is-collapsed': layoutStore.sidebarCollapsed && !layoutStore.isMobile }"
    >
      <el-header class="top-header" height="var(--header-height)">
        <div class="top-header__left">
          <el-button text class="collapse-btn" @click="layoutStore.toggleSidebar">
            <el-icon :size="18">
              <Fold v-if="!layoutStore.sidebarCollapsed" />
              <Expand v-else />
            </el-icon>
          </el-button>
        </div>

        <div class="top-header__right">
          <el-button type="danger" round class="estop-btn">急停</el-button>

          <el-dropdown trigger="click" class="alarm-dropdown">
            <div class="alarm-trigger">
              <el-icon><Warning /></el-icon>
              <span>
                {{
                  layoutStore.activeAlarms > 0
                    ? `${layoutStore.activeAlarms} 条报警`
                    : '无报警记录'
                }}
              </span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>暂无报警详情</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <el-dropdown trigger="click">
            <div class="user-dropdown">
              <el-avatar :size="28" class="user-avatar">
                {{ authStore.user?.displayName?.charAt(0) }}
              </el-avatar>
              <span v-show="!layoutStore.isMobile" class="user-dropdown__name">
                {{ authStore.user?.displayName }}
                <small>{{ authStore.user?.username }}</small>
              </span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <h2 class="page-heading">{{ route.meta.title ?? '系统' }}</h2>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.main-layout {
  height: 100vh;
  overflow: hidden;
  background: var(--app-bg);
}

.sidebar-mask {
  position: fixed;
  inset: 0;
  z-index: 999;
  background: rgba(0, 0, 0, 0.35);
}

.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #fff;
  border-right: 1px solid var(--card-border);
  transition: width 0.25s ease;
  overflow: hidden;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  height: var(--layout-header-height);
  padding: 0 var(--sidebar-padding-x);
  border-bottom: 1px solid #f2f3f5;
  flex-shrink: 0;
  box-sizing: border-box;
}

.sidebar-brand__icon {
  flex-shrink: 0;
  width: var(--sidebar-icon-size);
  height: var(--sidebar-icon-size);
  border-radius: 6px;
  display: grid;
  place-items: center;
  color: #fff;
  background: var(--primary-color);
}

.sidebar-brand__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  line-height: 1.3;
}

.sidebar-brand__subtitle {
  margin-top: 1px;
  font-size: 11px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
  padding: 8px 8px 8px 0;
  overflow-y: auto;
  --el-menu-base-level-padding: var(--sidebar-padding-x);
  --el-menu-icon-width: var(--sidebar-icon-size);
}

.sidebar-menu:not(.el-menu--collapse) {
  width: 100%;
}

.sidebar-menu :deep(.el-menu-item) {
  height: 44px;
  border-radius: 8px;
  margin-bottom: 4px;
  padding-right: 12px;
}

.sidebar-menu :deep(.el-menu-item .el-icon) {
  width: var(--sidebar-icon-size);
  height: var(--sidebar-icon-size);
  margin-right: 0;
  justify-content: center;
}

.sidebar.collapsed .sidebar-brand {
  justify-content: center;
  padding: 0;
  gap: 0;
}

.sidebar.collapsed .sidebar-menu {
  padding: 8px 0;
}

/* 收起：菜单项即外部容器，图标在容器内水平垂直居中 */
.sidebar-menu.el-menu--collapse {
  width: 100% !important;
}

.sidebar-menu.el-menu--collapse :deep(.el-menu-item) {
  position: relative;
  width: 100%;
  height: 44px;
  padding: 0 !important;
  margin: 0 0 4px;
}

.sidebar-menu.el-menu--collapse :deep(.el-menu-tooltip__trigger) {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 0 !important;
  box-sizing: border-box;
}

.sidebar-menu.el-menu--collapse :deep(.el-menu-item .el-icon) {
  width: var(--sidebar-icon-size);
  height: var(--sidebar-icon-size);
  margin: 0 !important;
  justify-content: center;
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  background: #ecf5ff;
  color: var(--primary-color);
}

.main-container {
  margin-left: var(--sidebar-width);
  height: 100vh;
  display: flex;
  flex-direction: column;
  min-width: 0;
  transition: margin-left 0.25s ease;
}

.main-container.is-collapsed {
  margin-left: var(--sidebar-collapsed-width);
}

.top-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  height: var(--layout-header-height) !important;
  padding: 0 16px;
  background: #fff;
  border-bottom: 1px solid var(--card-border);
  box-sizing: border-box;
  z-index: 900;
}

.top-header__left,
.top-header__right {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.top-header__right {
  flex-shrink: 0;
}

.collapse-btn {
  padding: 8px;
  color: var(--text-regular);
}

.estop-btn {
  min-width: 72px;
  font-weight: 600;
}

.alarm-trigger,
.user-dropdown {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  color: var(--text-regular);
  white-space: nowrap;
}

.alarm-trigger:hover,
.user-dropdown:hover {
  background: #f5f7fa;
}

.user-avatar {
  background: var(--primary-color);
  font-size: 13px;
}

.user-dropdown__name {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.user-dropdown__name small {
  color: var(--text-secondary);
  font-size: 11px;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 16px 20px 24px;
  overflow-x: hidden;
  overflow-y: auto;
}

@media (max-width: 992px) {
  .main-container,
  .main-container.is-collapsed {
    margin-left: 0;
  }

  .sidebar {
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.08);
  }

  .sidebar.collapsed {
    transform: translateX(calc(-1 * var(--sidebar-width)));
    width: var(--sidebar-width) !important;
  }

  .alarm-trigger span {
    display: none;
  }
}

@media (max-width: 576px) {
  .top-header {
    padding: 0 10px;
    gap: 8px;
  }

  .estop-btn {
    min-width: 56px;
    padding: 8px 12px;
  }

  .main-content {
    padding: 12px;
  }
}
</style>

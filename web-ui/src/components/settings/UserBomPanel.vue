<script setup lang="ts">
import { MapLocation, Monitor } from '@element-plus/icons-vue'
import UserBomSecurityPanel from '@/components/settings/UserBomSecurityPanel.vue'
import UserBomSiteMap from '@/components/settings/UserBomSiteMap.vue'
import { useUserBomStore } from '@/stores/userBom'

const userBomStore = useUserBomStore()

const paramListRows = [
  { category: '成品架', field: '产品长度规格', type: '整型 / mm', count: 24, note: '参见地图' },
  { category: '空滚架', field: '产品长度规格', type: '整型 / mm', count: 16, note: '参见地图' },
  { category: '分切机', field: '产品长度规格（滚筒长）', type: '整型 / mm', count: 16, note: '参见地图' },
  { category: '分切机', field: '左夹具位置（游标读数）', type: '整型 / cm', count: 16, note: '参见地图' },
  { category: '分切机', field: '右夹具位置（游标读数）', type: '整型 / cm', count: 16, note: '参见地图' },
  { category: '安防', field: '全局安防开关', type: '布尔', count: 1, note: '机器人示意' },
  { category: '安防', field: '本体安防开关', type: '布尔', count: 1, note: '机器人示意' },
  { category: '安防', field: '本体安防检测距离', type: '整型 / cm', count: 1, note: '机器人示意' },
  { category: '安防', field: '机械臂碰撞等级', type: '整型', count: 1, note: '机器人示意' },
  { category: '安防', field: 'AGV 底盘接近停止距离', type: '整型 / mm', count: 1, note: '机器人示意' },
]
</script>

<template>
  <div class="user-bom">
    <div class="user-bom__header page-card">
      <div>
        <h3>用户 BOM · 用户参数</h3>
        <p>
          与产品相关或需频繁调整的参数，面向用户开放。场地类参数采用地图简笔画标注位置，设备安防类参数标注在机器人示意位置。
        </p>
      </div>
      <div class="user-bom__actions">
        <el-button type="primary" @click="userBomStore.saveBom">保存参数</el-button>
        <el-button @click="userBomStore.resetBom">恢复默认</el-button>
      </div>
    </div>

    <div class="user-bom__sections page-card">
      <div class="section-tabs">
        <button
          class="section-tab"
          :class="{ active: userBomStore.activeSection === 'site' }"
          @click="userBomStore.activeSection = 'site'"
        >
          <el-icon><MapLocation /></el-icon>
          场地参数
        </button>
        <button
          class="section-tab"
          :class="{ active: userBomStore.activeSection === 'security' }"
          @click="userBomStore.activeSection = 'security'"
        >
          <el-icon><Monitor /></el-icon>
          安防 · 设备参数
        </button>
      </div>

      <UserBomSiteMap v-show="userBomStore.activeSection === 'site'" />
      <UserBomSecurityPanel v-show="userBomStore.activeSection === 'security'" />
    </div>

    <div class="user-bom__param-list page-card">
      <h4>参数清单</h4>
      <el-table :data="paramListRows" size="small" stripe border>
        <el-table-column prop="category" label="分类" width="120" />
        <el-table-column prop="field" label="字段" min-width="160" />
        <el-table-column prop="type" label="类型/单位" width="120" />
        <el-table-column prop="count" label="数量" width="72" align="center" />
        <el-table-column prop="note" label="说明" min-width="140" />
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.user-bom {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.user-bom__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 16px;
}

.user-bom__header h3 {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 600;
}

.user-bom__header p {
  margin: 0;
  max-width: 640px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.user-bom__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.user-bom__sections {
  padding: 16px;
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
}

.section-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.section-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
  color: var(--text-regular);
  cursor: pointer;
  transition: all 0.2s;
}

.section-tab:hover {
  color: var(--primary-color);
  border-color: #b3d8ff;
}

.section-tab.active {
  color: #fff;
  background: var(--primary-color);
  border-color: var(--primary-color);
}

.user-bom__param-list {
  padding: 16px;
}

.user-bom__param-list h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
}
</style>

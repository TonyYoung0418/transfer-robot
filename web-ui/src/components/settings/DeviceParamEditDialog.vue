<script setup lang="ts">
import { ref, watch } from 'vue'
import type { DeviceParamRecord } from '@/types/settings'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  record: DeviceParamRecord
}>()

const emit = defineEmits<{
  save: [value: DeviceParamRecord]
}>()

const settingsStore = useSettingsStore()
const form = ref<DeviceParamRecord>({ ...props.record })

watch(
  () => props.record,
  (value) => {
    form.value = { ...value }
  },
)

function closeDialog() {
  settingsStore.editDialogVisible = false
  settingsStore.editingRecord = null
}

function onSave() {
  emit('save', { ...form.value })
}
</script>

<template>
  <el-dialog
    :model-value="settingsStore.editDialogVisible"
    :title="`编辑参数 · ${form.name}`"
    width="720px"
    align-center
    destroy-on-close
    class="device-param-dialog"
    @close="closeDialog"
  >
    <el-form label-width="108px" label-position="left">
      <el-divider content-position="left">基础信息</el-divider>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="工位名称">
            <el-input v-model="form.name" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="设备 ID">
            <el-input-number v-model="form.deviceId" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="AGV 导航点">
            <el-input-number v-model="form.agvPoint" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="朝向">
            <el-select v-model="form.orientation" clearable placeholder="—" class="full-width">
              <el-option label="left" value="left" />
              <el-option label="right" value="right" />
              <el-option label="mid" value="mid" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="长度">
            <el-input-number v-model="form.length" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="区域">
            <el-input-number v-model="form.area" :min="0" :max="9" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-divider content-position="left">机械臂位姿</el-divider>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="robotX">
            <el-input-number v-model="form.robotX" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="robotY">
            <el-input-number v-model="form.robotY" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="robotZ">
            <el-input-number v-model="form.robotZ" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="robotThX">
            <el-input-number v-model="form.robotThX" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="robotThY">
            <el-input-number v-model="form.robotThY" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="robotThZ">
            <el-input-number v-model="form.robotThZ" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-divider content-position="left">AGV 坐标</el-divider>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="AGV-X">
            <el-input-number v-model="form.agvX" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="AGV-Y">
            <el-input-number v-model="form.agvY" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="AGV-th">
            <el-input-number v-model="form.agvTh" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-divider content-position="left">分切机筒位</el-divider>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="tong-L">
            <el-input-number v-model="form.tongL" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="tong-R">
            <el-input-number v-model="form.tongR" :controls="false" class="full-width" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <el-button @click="closeDialog">取消</el-button>
      <el-button type="primary" @click="onSave">保存</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.full-width {
  width: 100%;
}

:deep(.full-width .el-input__inner) {
  text-align: left;
}
</style>

<style>
.device-param-dialog.el-dialog {
  margin: auto !important;
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
}

.device-param-dialog .el-dialog__header,
.device-param-dialog .el-dialog__footer {
  flex-shrink: 0;
}

.device-param-dialog .el-dialog__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
</style>

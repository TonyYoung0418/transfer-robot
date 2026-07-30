<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Delete, DocumentCopy, Plus, View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { CONSTRAINT_INSTRUCTION_TYPES } from '@/constants/constraintInstructions'
import { useAutoStore } from '@/stores/auto'
import { useWorkflowEditorStore } from '@/stores/workflowEditor'
import type { ConstraintInstructionType } from '@/types/workflow'
import {
  buildStepsFromInstructions,
  defaultDraftForType,
  formatInstructionPoints,
  rackStationOptions,
  slitterStationOptions,
  stationDisplay,
  tubeStationOptions,
  validateInstruction,
} from '@/utils/constraintInstructions'

const workflowStore = useWorkflowEditorStore()
const autoStore = useAutoStore()

const selectedIds = ref<string[]>([])
const showFlowDetail = ref(false)

const entry = reactive({
  type: 'load-single' as ConstraintInstructionType,
  start1: '',
  end1: '',
  start2: '',
  end2: '',
})

const activeTypeMeta = computed(() =>
  CONSTRAINT_INSTRUCTION_TYPES.find((item) => item.value === entry.type),
)

const isLoad = computed(() => entry.type.startsWith('load'))
const isDouble = computed(() => entry.type.endsWith('double'))

const startOptions = computed(() =>
  isLoad.value ? tubeStationOptions() : slitterStationOptions(),
)
const endOptions = computed(() =>
  isLoad.value ? slitterStationOptions() : rackStationOptions(),
)

const instructionRows = computed(() =>
  workflowStore.constraintForm.instructions.map((instruction, index) => {
    const { startText, endText } = formatInstructionPoints(instruction)
    const typeLabel =
      CONSTRAINT_INSTRUCTION_TYPES.find((item) => item.value === instruction.type)?.label ?? ''
    return {
      id: instruction.id,
      index: index + 1,
      typeLabel,
      startText,
      endText,
    }
  }),
)

const previewSteps = computed(() =>
  buildStepsFromInstructions(workflowStore.constraintForm.instructions),
)

function resetEntry(type = entry.type) {
  const defaults = defaultDraftForType(type)
  entry.type = type
  entry.start1 = defaults.start1
  entry.end1 = defaults.end1
  entry.start2 = defaults.start2 ?? ''
  entry.end2 = defaults.end2 ?? ''
}

watch(
  () => entry.type,
  (type) => resetEntry(type),
  { immediate: true },
)

function addInstruction() {
  const payload = {
    type: entry.type,
    start1: entry.start1,
    end1: entry.end1,
    start2: isDouble.value ? entry.start2 : undefined,
    end2: isDouble.value ? entry.end2 : undefined,
  }
  const error = validateInstruction(payload)
  if (error) {
    ElMessage.warning(error)
    return
  }

  workflowStore.constraintForm.instructions.push({
    id: `inst-${Date.now()}`,
    ...payload,
  })
  ElMessage.success('已添加指令')
}

function handleSelectionChange(rows: typeof instructionRows.value) {
  selectedIds.value = rows.map((row) => row.id)
}

function deleteSelected() {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选中要删除的指令')
    return
  }
  workflowStore.removeConstraintInstructions(selectedIds.value)
  selectedIds.value = []
}

function clearAll() {
  if (workflowStore.constraintForm.instructions.length === 0) return
  workflowStore.clearConstraintInstructions()
  selectedIds.value = []
}

function saveAndPublish() {
  const task = workflowStore.saveWorkflowToLibrary()
  if (task) {
    autoStore.addUserTask(task)
  }
}

function loadSaved(item: (typeof workflowStore.savedWorkflows)[number]) {
  workflowStore.loadSavedWorkflow(item)
}
</script>

<template>
  <div class="constraint-editor">
    <header class="constraint-editor__header page-card">
      <div class="constraint-editor__title">
        <h3>指令式工艺流程</h3>
        <p>按顺序录入上料 / 卸料指令，系统自动展开为 AGV 搬运步骤并保存任务。</p>
      </div>
      <el-input
        v-model="workflowStore.constraintForm.name"
        class="constraint-editor__name"
        placeholder="任务名称，如：12线双卷卸料"
        clearable
      />
    </header>

    <div class="constraint-editor__body">
      <section class="entry-panel page-card">
        <div class="panel-head">
          <h4>指令录入</h4>
          <span class="panel-head__tag">{{ activeTypeMeta?.label }}</span>
        </div>

        <el-form label-width="96px" label-position="left" class="entry-form">
          <el-form-item label="指令类型">
            <el-select v-model="entry.type" style="width: 100%">
              <el-option
                v-for="item in CONSTRAINT_INSTRUCTION_TYPES"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="起始位置 1">
            <el-select v-model="entry.start1" filterable placeholder="选择起点" style="width: 100%">
              <el-option
                v-for="label in startOptions"
                :key="label"
                :label="stationDisplay(label)"
                :value="label"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="终点位置 1">
            <el-select v-model="entry.end1" filterable placeholder="选择终点" style="width: 100%">
              <el-option
                v-for="label in endOptions"
                :key="label"
                :label="stationDisplay(label)"
                :value="label"
              />
            </el-select>
          </el-form-item>

          <template v-if="isDouble">
            <el-form-item label="起始位置 2">
              <el-select v-model="entry.start2" filterable placeholder="选择起点" style="width: 100%">
                <el-option
                  v-for="label in startOptions"
                  :key="label"
                  :label="stationDisplay(label)"
                  :value="label"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="终点位置 2">
              <el-select v-model="entry.end2" filterable placeholder="选择终点" style="width: 100%">
                <el-option
                  v-for="label in endOptions"
                  :key="label"
                  :label="stationDisplay(label)"
                  :value="label"
                />
              </el-select>
            </el-form-item>
          </template>
        </el-form>

        <p v-if="activeTypeMeta" class="entry-hint">{{ activeTypeMeta.hint }}</p>

        <el-button type="primary" class="entry-add" :icon="Plus" @click="addInstruction">
          添加指令
        </el-button>
      </section>

      <section class="list-panel page-card">
        <div class="panel-head">
          <h4>指令列表</h4>
          <span class="panel-head__count">共 {{ instructionRows.length }} 条</span>
        </div>

        <p v-if="instructionRows.length === 0" class="list-empty">
          完成编辑后，在此查看已添加的指令序列。
        </p>

        <el-table
          v-else
          :data="instructionRows"
          size="small"
          stripe
          border
          max-height="280"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="42" align="center" />
          <el-table-column prop="index" label="#" width="48" align="center" />
          <el-table-column prop="typeLabel" label="类型" width="108" />
          <el-table-column prop="startText" label="起点" min-width="140" show-overflow-tooltip />
          <el-table-column prop="endText" label="终点" min-width="140" show-overflow-tooltip />
        </el-table>

        <div class="list-actions">
          <el-button size="small" :icon="Delete" :disabled="!selectedIds.length" @click="deleteSelected">
            删除选中
          </el-button>
          <el-button size="small" :disabled="!instructionRows.length" @click="clearAll">
            清空列表
          </el-button>
          <el-button
            size="small"
            type="primary"
            plain
            :icon="View"
            :disabled="!previewSteps.length"
            @click="showFlowDetail = !showFlowDetail"
          >
            {{ showFlowDetail ? '收起' : '查看' }}工艺流程详情
          </el-button>
        </div>

        <div v-if="showFlowDetail && previewSteps.length" class="flow-detail">
          <h5>工艺流程详情（{{ previewSteps.length }} 步）</h5>
          <el-table :data="previewSteps" size="small" stripe border max-height="240">
            <el-table-column prop="order" label="序号" width="56" align="center" />
            <el-table-column prop="action" label="动作" min-width="100" />
            <el-table-column prop="target" label="目标点位" min-width="140" show-overflow-tooltip />
            <el-table-column prop="armState" label="收臂" width="80" />
          </el-table>
        </div>

        <div class="list-footer">
          <el-button type="primary" :disabled="!previewSteps.length" @click="saveAndPublish">
            保存并加入执行列表
          </el-button>
          <el-button @click="workflowStore.resetConstraintForm(); selectedIds = []">重置</el-button>
        </div>

        <div
          v-if="workflowStore.savedWorkflows.filter((w) => w.mode === 'constraint').length"
          class="saved-list"
        >
          <h5>已保存任务</h5>
          <button
            v-for="item in workflowStore.savedWorkflows.filter((w) => w.mode === 'constraint')"
            :key="item.id"
            class="saved-item"
            @click="loadSaved(item)"
          >
            <el-icon><DocumentCopy /></el-icon>
            <span>{{ item.name }}</span>
            <small>{{ item.steps.length }} 步</small>
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.constraint-editor {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.constraint-editor__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  flex-shrink: 0;
}

.constraint-editor__title h3 {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.constraint-editor__title p {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.5;
}

.constraint-editor__name {
  width: min(280px, 100%);
  flex-shrink: 0;
}

.constraint-editor__body {
  display: grid;
  grid-template-columns: minmax(300px, 360px) minmax(0, 1fr);
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.entry-panel,
.list-panel {
  padding: 16px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.panel-head h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.panel-head__tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  color: var(--primary-color);
  background: #ecf5ff;
}

.panel-head__count {
  font-size: 12px;
  color: var(--text-secondary);
}

.entry-form :deep(.el-form-item) {
  margin-bottom: 12px;
}

.entry-hint {
  margin: 4px 0 12px;
  padding: 8px 10px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
  background: #f5f7fa;
  border-radius: 6px;
}

.entry-add {
  width: 100%;
}

.list-empty {
  margin: 0 0 12px;
  padding: 32px 12px;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
  border: 1px dashed #dcdfe6;
  border-radius: 8px;
  background: #fafafa;
}

.list-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.flow-detail {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed #e4e7ed;
}

.flow-detail h5 {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.list-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #ebeef5;
}

.saved-list {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px dashed #e4e7ed;
}

.saved-list h5 {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
}

.saved-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 8px 10px;
  margin-bottom: 6px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fff;
  font-size: 12px;
  color: var(--text-regular);
  cursor: pointer;
  text-align: left;
}

.saved-item:hover {
  border-color: #b3d8ff;
  color: var(--primary-color);
}

.saved-item small {
  margin-left: auto;
  color: var(--text-secondary);
}

@media (max-width: 960px) {
  .constraint-editor__header {
    flex-direction: column;
    align-items: stretch;
  }

  .constraint-editor__name {
    width: 100%;
  }

  .constraint-editor__body {
    grid-template-columns: 1fr;
  }
}
</style>

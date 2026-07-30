<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserBomStore } from '@/stores/userBom'

const userBomStore = useUserBomStore()

const slitter12Top = ['12A1', '12N', '12A3', '12A4']
const slitter12Bottom = ['12B1', '12B2', '12B3', '12B4']
const slitter11Top = ['11A1', '11A2', '11N', '11A4']
const slitter11Bottom = ['11B1', '11B2', '11B3', '11B4']

const slitterZones = [
  { title: '12 线 · 分切机', rows: [slitter12Top, slitter12Bottom] },
  { title: '11 线 · 分切机', rows: [slitter11Top, slitter11Bottom] },
]

const tubeK1Left = ['K1-1', 'K1-2', 'K1-3', 'K1-4']
const tubeK1Right = ['K1-5', 'K1-6', 'K1-7', 'K1-8']
const tubeK2Left = ['K2-5', 'K2-6', 'K2-7', 'K2-8']
const tubeK2Right = ['K2-1', 'K2-2', 'K2-3', 'K2-4']
const rackGroups = [1, 2, 3, 4]
const batchTubeLength = ref<number>()
const batchRackLength = ref<number>()
const batchSlitterLength = ref<number>()

function rackLabels(group: number) {
  return Array.from({ length: 6 }, (_, i) => `${group}-${i + 1}`)
}

function applyBatchLength(kind: 'tube' | 'rack' | 'slitter') {
  const lengths = {
    tube: batchTubeLength.value,
    rack: batchRackLength.value,
    slitter: batchSlitterLength.value,
  }
  const length = lengths[kind]
  if (!length || length < 1) return

  if (kind === 'tube') userBomStore.setAllTubeLengths(length)
  else if (kind === 'rack') userBomStore.setAllRackLengths(length)
  else userBomStore.setAllSlitterLengths(length)

  const labels = { tube: '空滚架', rack: '成品架', slitter: '分切机' }
  ElMessage.success(`已将全部${labels[kind]}长度设为 ${length} mm`)
}
</script>

<template>
  <div class="site-map">
    <div class="site-map__legend">
      <span><i class="dot dot--slitter" />分切机工位 · 左/右夹头(cm) · 滚筒长(mm)</span>
      <span><i class="dot dot--tube" />空滚架 · 左右两侧 · 产品长度(mm)</span>
      <span><i class="dot dot--rack" />成品架 · 产品长度(mm)</span>
    </div>

    <div class="batch-lengths" aria-label="批量设置长度">
      <div class="batch-length batch-length--tube">
        <span>空滚架长度</span>
        <el-input-number v-model="batchTubeLength" :min="1" :step="1" :precision="0" controls-position="right" size="small" />
        <small>mm</small>
        <el-button size="small" @click="applyBatchLength('tube')">全部设置</el-button>
      </div>
      <div class="batch-length batch-length--rack">
        <span>成品架长度</span>
        <el-input-number v-model="batchRackLength" :min="1" :step="1" :precision="0" controls-position="right" size="small" />
        <small>mm</small>
        <el-button size="small" @click="applyBatchLength('rack')">全部设置</el-button>
      </div>
      <div class="batch-length batch-length--slitter">
        <span>分切机滚筒长度</span>
        <el-input-number v-model="batchSlitterLength" :min="1" :step="1" :precision="0" controls-position="right" size="small" />
        <small>mm</small>
        <el-button size="small" @click="applyBatchLength('slitter')">全部设置</el-button>
      </div>
    </div>

    <div class="site-map__slitters">
      <section v-for="zone in slitterZones" :key="zone.title" class="slitter-zone">
        <header class="zone-title zone-title--slitter">{{ zone.title }}</header>
        <div class="slitter-rows">
          <div v-for="(row, rowIndex) in zone.rows" :key="rowIndex" class="slitter-row">
            <div v-for="label in row" :key="label" class="slitter-cell">
              <div class="slitter-cell__bar" />
              <div class="slitter-cell__fields">
                <label>{{ label }}-L</label>
                <el-input-number
                  :model-value="userBomStore.getSlitter(label)?.leftChuck ?? undefined"
                  :controls="false"
                  size="small"
                  class="param-input"
                  @update:model-value="userBomStore.updateSlitter(label, { leftChuck: $event ?? null })"
                />
                <label>{{ label }}-长</label>
                <el-input-number
                  :model-value="userBomStore.getSlitter(label)?.rollerLength ?? undefined"
                  :controls="false"
                  size="small"
                  class="param-input"
                  @update:model-value="userBomStore.updateSlitter(label, { rollerLength: $event ?? null })"
                />
                <label>{{ label }}-R</label>
                <el-input-number
                  :model-value="userBomStore.getSlitter(label)?.rightChuck ?? undefined"
                  :controls="false"
                  size="small"
                  class="param-input"
                  @update:model-value="userBomStore.updateSlitter(label, { rightChuck: $event ?? null })"
                />
              </div>
            </div>
          </div>
        </div>
        <p v-if="zone.title.startsWith('12')" class="zone-hint">左右夹头单位为 cm，滚筒长度单位为 mm</p>
      </section>
    </div>

    <div class="site-map__floor">
      <section class="tube-zone">
        <header class="zone-title zone-title--tube">空滚架 K1</header>
        <div class="tube-sides">
          <span class="tube-sides__header tube-sides__header--left">左侧</span>
          <span class="tube-sides__header tube-sides__header--right">右侧</span>
          <div v-for="(leftLabel, index) in tubeK1Left" :key="leftLabel" class="tube-row">
            <div class="tube-cell">
              <label>{{ leftLabel }}-长</label>
              <el-input-number
                :model-value="userBomStore.getTube(leftLabel)?.productLength ?? undefined"
                :controls="false"
                size="small"
                class="param-input param-input--tube"
                @update:model-value="userBomStore.updateTube(leftLabel, { productLength: $event ?? null })"
              />
              <span class="tube-cell__bar" />
            </div>
            <div class="tube-cell">
              <label>{{ tubeK1Right[index] }}-长</label>
              <el-input-number
                :model-value="userBomStore.getTube(tubeK1Right[index])?.productLength ?? undefined"
                :controls="false"
                size="small"
                class="param-input param-input--tube"
                @update:model-value="userBomStore.updateTube(tubeK1Right[index], { productLength: $event ?? null })"
              />
              <span class="tube-cell__bar" />
            </div>
          </div>
        </div>
      </section>

      <div class="rack-zones">
        <section v-for="group in rackGroups" :key="group" class="rack-zone">
          <header class="zone-title zone-title--rack">{{ group }} 组成品架</header>
          <div class="rack-grid">
            <div v-for="label in rackLabels(group)" :key="label" class="rack-cell">
              <span class="rack-cell__dot" />
              <label>{{ label }}-长</label>
              <el-input-number
                :model-value="userBomStore.getRack(label)?.productLength ?? undefined"
                :controls="false"
                size="small"
                class="param-input param-input--rack"
                @update:model-value="userBomStore.updateRack(label, { productLength: $event ?? null })"
              />
            </div>
          </div>
        </section>
      </div>

      <section class="tube-zone">
        <header class="zone-title zone-title--tube">空滚架 K2</header>
        <div class="tube-sides">
          <span class="tube-sides__header tube-sides__header--left">左侧</span>
          <span class="tube-sides__header tube-sides__header--right">右侧</span>
          <div v-for="(leftLabel, index) in tubeK2Left" :key="leftLabel" class="tube-row">
            <div class="tube-cell">
              <label>{{ leftLabel }}-长</label>
              <el-input-number
                :model-value="userBomStore.getTube(leftLabel)?.productLength ?? undefined"
                :controls="false"
                size="small"
                class="param-input param-input--tube"
                @update:model-value="userBomStore.updateTube(leftLabel, { productLength: $event ?? null })"
              />
              <span class="tube-cell__bar" />
            </div>
            <div class="tube-cell">
              <label>{{ tubeK2Right[index] }}-长</label>
              <el-input-number
                :model-value="userBomStore.getTube(tubeK2Right[index])?.productLength ?? undefined"
                :controls="false"
                size="small"
                class="param-input param-input--tube"
                @update:model-value="userBomStore.updateTube(tubeK2Right[index], { productLength: $event ?? null })"
              />
              <span class="tube-cell__bar" />
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.site-map {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 100%;
  min-width: 0;
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 10px;
  background: linear-gradient(180deg, #eef5ff 0%, #f8fafc 100%);
  box-sizing: border-box;
}

.site-map__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  font-size: 12px;
  color: var(--text-secondary);
}

.batch-lengths {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px;
  border: 1px solid #dcdfe6;
  background: #fff;
}

.batch-length {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-left: 3px solid #909399;
  background: #f7f8fa;
}

.batch-length--tube { border-left-color: #13c2c2; }
.batch-length--rack { border-left-color: #e6a23c; }
.batch-length--slitter { border-left-color: #409eff; }

.batch-length span {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.batch-length :deep(.el-input-number) { width: 120px; }

.batch-length small {
  color: var(--text-secondary);
  font-size: 11px;
}

.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 6px;
  border-radius: 50%;
  vertical-align: middle;
}

.dot--slitter {
  background: #409eff;
}

.dot--tube {
  background: #13c2c2;
}

.dot--rack {
  background: #e6a23c;
}

.site-map__slitters {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.slitter-zone {
  padding: 12px;
  border: 2px solid #409eff;
  border-radius: 8px;
  background: #fff;
}

.zone-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
}

.zone-title--slitter {
  color: #409eff;
}

.zone-title--tube {
  color: #13c2c2;
}

.zone-title--rack {
  color: #e6a23c;
}

.zone-hint {
  margin: 10px 0 0;
  font-size: 11px;
  color: var(--text-secondary);
}

.slitter-rows {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.slitter-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.slitter-cell {
  border: 1px solid #d9ecff;
  border-radius: 6px;
  padding: 6px;
  background: #fafcff;
}

.slitter-cell__bar {
  height: 8px;
  margin-bottom: 6px;
  border-radius: 3px;
  background: #409eff;
}

.slitter-cell__fields {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 6px;
  align-items: center;
}

.slitter-cell__fields label {
  font-size: 10px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.site-map__floor {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 2.9fr) minmax(0, 1.05fr);
  gap: 10px;
  align-items: start;
  min-width: 0;
  width: 100%;
}

.tube-zone {
  min-width: 0;
  padding: 8px 6px;
  border: 2px solid #13c2c2;
  border-radius: 8px;
  background: #fff;
}

.tube-sides {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 5px 6px;
}

.tube-sides__header {
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  color: #13c2c2;
  padding-bottom: 2px;
  border-bottom: 1px dashed #b5f5ec;
}

.tube-row {
  display: contents;
}

.tube-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 4px 5px;
  border: 1px solid #b5f5ec;
  border-radius: 6px;
  background: #f0fffe;
}

.tube-cell label {
  font-size: 10px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tube-cell__bar {
  height: 5px;
  border-radius: 3px;
  background: #13c2c2;
}

.rack-zones {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}

.rack-zone {
  min-width: 0;
  padding: 8px 6px;
  border: 2px solid #e6a23c;
  border-radius: 8px;
  background: #fff;
}

.rack-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(3, auto);
  grid-auto-flow: column;
  gap: 6px;
}

.rack-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 6px 4px;
  border: 1px solid #faecd8;
  border-radius: 6px;
  background: #fffbf0;
}

.rack-cell__dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #e6a23c;
  flex-shrink: 0;
}

.rack-cell label {
  font-size: 10px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.param-input {
  width: 100%;
  min-width: 0;
}

.param-input--tube {
  width: 100%;
  max-width: 100%;
}

.param-input--tube :deep(.el-input-number),
.param-input--rack :deep(.el-input-number) {
  width: 100%;
}

.param-input--tube :deep(.el-input),
.param-input--rack :deep(.el-input) {
  width: 100%;
}

.param-input--rack {
  width: 100%;
}

.param-input :deep(.el-input__inner) {
  text-align: center;
  padding: 0 2px;
  font-size: 12px;
}

.param-input :deep(.el-input__wrapper) {
  padding-left: 4px;
  padding-right: 4px;
}

@media (max-width: 1200px) {
  .site-map__slitters {
    grid-template-columns: 1fr;
  }

  .site-map__floor {
    grid-template-columns: 1fr;
  }

  .rack-zones {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .batch-length {
    width: 100%;
  }

  .batch-length :deep(.el-input-number) {
    flex: 1;
  }

  .slitter-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .rack-zones {
    grid-template-columns: 1fr;
  }
}
</style>

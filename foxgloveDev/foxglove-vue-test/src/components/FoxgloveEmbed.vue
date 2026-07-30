<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { FoxgloveViewer } from '@foxglove/embed'

/** Foxglove Bridge WebSocket（ROS 2） */
const WS_URL = 'ws://localhost:8765'

/** 本机自托管开源 Studio：bash scripts/run-local-studio.sh */
const FOXGLOVE_SRC =
  import.meta.env.VITE_FOXGLOVE_SRC ?? 'http://localhost:8080/'

const containerRef = ref<HTMLElement | null>(null)
const status = ref<'loading' | 'ready' | 'error'>('loading')
const errorMessage = ref<string | null>(null)

let viewer: FoxgloveViewer | null = null

function connect() {
  if (!viewer?.isReady()) {
    return
  }
  status.value = 'loading'
  errorMessage.value = null
  viewer.setDataSource({
    type: 'live',
    protocol: 'foxglove-websocket',
    url: WS_URL,
  })
}

function initViewer() {
  if (!containerRef.value) {
    return
  }

  viewer = new FoxgloveViewer({
    parent: containerRef.value,
    orgSlug: undefined,
    src: FOXGLOVE_SRC,
    initialDataSource: {
      type: 'live',
      protocol: 'foxglove-websocket',
      url: WS_URL,
    },
  })

  viewer.addEventListener('ready', () => {
    status.value = 'ready'
    errorMessage.value = null
  })

  viewer.addEventListener('error', (e) => {
    status.value = 'error'
    errorMessage.value = e.detail
  })
}

onMounted(() => {
  initViewer()
})

onBeforeUnmount(() => {
  viewer?.destroy()
  viewer = null
})
</script>

<template>
  <div class="embed-page">
    <header class="toolbar">
      <div class="toolbar-info">
        <h1>Foxglove 自托管嵌入测试</h1>
        <p>
          Studio:
          <code>{{ FOXGLOVE_SRC }}</code>
        </p>
        <p>
          Bridge:
          <code>{{ WS_URL }}</code>
        </p>
        <p class="hint">
          Studio:
          <code>bash scripts/run-local-studio.sh</code>
          · Bridge 需 0.8.x（与 3.2 不兼容）见 dev.md
        </p>
      </div>
      <div class="toolbar-actions">
        <span class="status" :data-state="status">
          {{
            status === 'loading'
              ? '连接中…'
              : status === 'ready'
                ? '已就绪'
                : '错误'
          }}
        </span>
        <button type="button" :disabled="status === 'loading'" @click="connect">
          重新连接
        </button>
      </div>
    </header>

    <p v-if="errorMessage" class="error-banner">{{ errorMessage }}</p>

    <div ref="containerRef" class="viewer-container" />
  </div>
</template>

<style scoped>
.embed-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
}

.toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
  flex-shrink: 0;
}

.toolbar-info h1 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #111827;
}

.toolbar-info p {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  color: #6b7280;
}

.toolbar-info .hint {
  font-size: 0.75rem;
  color: #9ca3af;
}

.toolbar-info code {
  font-family: ui-monospace, monospace;
  font-size: 0.8125rem;
  color: #1f2937;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.status {
  font-size: 0.875rem;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  background: #e5e7eb;
  color: #374151;
}

.status[data-state='ready'] {
  background: #d1fae5;
  color: #065f46;
}

.status[data-state='error'] {
  background: #fee2e2;
  color: #991b1b;
}

button {
  padding: 0.375rem 0.75rem;
  font-size: 0.875rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  background: #fff;
  cursor: pointer;
}

button:hover:not(:disabled) {
  background: #f3f4f6;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-banner {
  margin: 0;
  padding: 0.5rem 1rem;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 0.875rem;
  flex-shrink: 0;
}

.viewer-container {
  flex: 1;
  min-height: 0;
  position: relative;
}

.viewer-container :deep(iframe) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: none;
}
</style>

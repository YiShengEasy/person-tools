<template>
  <div class="workspace-panel">
    <div class="workspace-header">
      <span>剪贴板历史</span>
      <input
        v-model="search"
        placeholder="搜索..."
        class="search-input"
      />
      <button @click="clearAll" style="padding: 2px 10px; font-size: 12px;">清空</button>
    </div>
    <div class="workspace-body clipboard-list">
      <div v-if="filtered.length === 0" class="empty-msg">暂无记录</div>
      <div
        v-for="entry in filtered"
        :key="entry.id"
        class="clip-item"
        @click="copyEntry(entry)"
        :title="entry.text"
      >
        <div class="clip-text">{{ truncate(entry.text) }}</div>
        <div class="clip-meta">
          <span class="clip-time">{{ formatTime(entry.time) }}</span>
          <span v-if="copiedId === entry.id" class="clip-copied">已复制</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface ClipboardEntry {
  id: number
  text: string
  time: number
}

const entries = ref<ClipboardEntry[]>([])
const search = ref('')
const copiedId = ref<number | null>(null)
let cleanup: (() => void) | null = null
let copiedTimeout: ReturnType<typeof setTimeout> | null = null

const MAX_ENTRIES = 200

const filtered = computed(() => {
  if (!search.value) return entries.value
  const q = search.value.toLowerCase()
  return entries.value.filter((e) => e.text.toLowerCase().includes(q))
})

function truncate(text: string, max = 200): string {
  if (text.length <= max) return text
  return text.substring(0, max) + '...'
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

function copyEntry(entry: ClipboardEntry) {
  window.api.clipboardWrite(entry.text)
  copiedId.value = entry.id
  if (copiedTimeout) clearTimeout(copiedTimeout)
  copiedTimeout = setTimeout(() => {
    copiedId.value = null
  }, 1500)
}

function clearAll() {
  entries.value = []
}

onMounted(() => {
  cleanup = window.api.onClipboardChange((entry) => {
    entries.value.unshift(entry)
    if (entries.value.length > MAX_ENTRIES) {
      entries.value = entries.value.slice(0, MAX_ENTRIES)
    }
  })
})

onUnmounted(() => {
  cleanup?.()
  if (copiedTimeout) clearTimeout(copiedTimeout)
})
</script>

<style scoped>
.search-input {
  margin-left: auto;
  width: 140px;
  padding: 3px 8px;
  font-size: 12px;
}

.clipboard-list {
  padding: 4px;
}

.empty-msg {
  text-align: center;
  color: var(--text-muted);
  padding: 40px 0;
}

.clip-item {
  padding: 8px 10px;
  margin-bottom: 2px;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  cursor: pointer;
  transition: background 0.15s;
}

.clip-item:hover {
  background: var(--bg-hover);
}

.clip-text {
  font-family: 'Cascadia Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.4;
  white-space: pre-wrap;
  word-break: break-all;
  color: var(--text-primary);
}

.clip-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
}

.clip-time {
  font-size: 11px;
  color: var(--text-muted);
}

.clip-copied {
  font-size: 11px;
  color: var(--success);
  font-weight: 600;
}
</style>

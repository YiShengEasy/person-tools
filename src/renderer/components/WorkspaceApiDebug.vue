<template>
  <div class="workspace-panel">
    <div class="workspace-header">
      <span>接口调试</span>
    </div>
    <div class="workspace-body api-body">
      <!-- 请求栏 -->
      <div class="request-bar">
        <select v-model="method" class="method-select">
          <option>GET</option>
          <option>POST</option>
          <option>PUT</option>
          <option>DELETE</option>
          <option>PATCH</option>
        </select>
        <input
          v-model="url"
          placeholder="输入请求 URL"
          class="url-input"
          @keyup.enter="sendRequest"
        />
        <button class="primary" @click="sendRequest" :disabled="loading">
          {{ loading ? '发送中...' : '发送' }}
        </button>
      </div>

      <!-- Token 栏 -->
      <div class="token-bar">
        <label class="token-check">
          <input type="checkbox" v-model="useToken" />
          <span>Bearer Token</span>
        </label>
        <input
          v-model="token"
          placeholder="输入 Token"
          class="token-input"
          :disabled="!useToken"
        />
      </div>

      <!-- Tab 区域 -->
      <div class="tab-bar">
        <span :class="['tab', { active: activeTab === 'headers' }]" @click="activeTab = 'headers'">
          请求头
        </span>
        <span :class="['tab', { active: activeTab === 'body' }]" @click="activeTab = 'body'">
          请求体
        </span>
        <span :class="['tab', { active: activeTab === 'history' }]" @click="activeTab = 'history'">
          历史 ({{ history.length }})
        </span>
      </div>

      <!-- 请求头 -->
      <div v-if="activeTab === 'headers'" class="tab-content">
        <div v-for="(h, i) in headers" :key="i" class="kv-row">
          <input v-model="h.key" placeholder="Key" class="kv-input" />
          <input v-model="h.value" placeholder="Value" class="kv-input" />
          <button class="kv-del" @click="headers.splice(i, 1)">✕</button>
        </div>
        <button @click="headers.push({ key: '', value: '' })" style="font-size: 12px; margin-top: 4px;">
          + 添加
        </button>
      </div>

      <!-- 请求体 -->
      <div v-if="activeTab === 'body'" class="tab-content">
        <textarea
          v-model="body"
          placeholder='{"key": "value"}'
          class="body-textarea"
        ></textarea>
      </div>

      <!-- 历史记录 -->
      <div v-if="activeTab === 'history'" class="tab-content history-list">
        <div v-if="history.length === 0" class="empty-msg">暂无记录</div>
        <div
          v-for="(item, i) in history"
          :key="i"
          class="history-item"
          @click="loadHistory(item)"
        >
          <span :class="['method-tag', item.method.toLowerCase()]">{{ item.method }}</span>
          <span class="history-url">{{ item.url }}</span>
          <span class="history-status" v-if="item.status">{{ item.status }}</span>
          <span class="history-time">{{ formatTime(item.timestamp) }}</span>
        </div>
      </div>

      <!-- 响应区域 -->
      <div class="response-section">
        <div class="response-header" v-if="response">
          <span>响应</span>
          <span :class="['status-badge', statusClass]">{{ response.status }} {{ response.statusText }}</span>
          <span class="response-time">{{ response.time }}ms</span>
          <button class="copy-btn" @click="copyResponse" :title="copied ? '已复制' : '复制响应'">
            {{ copied ? '已复制' : '复制' }}
          </button>
          <span :class="['tab', { active: responseTab === 'body' }]" @click="responseTab = 'body'" style="margin-left: auto;">
            Body
          </span>
          <span :class="['tab', { active: responseTab === 'headers' }]" @click="responseTab = 'headers'">
            Headers
          </span>
        </div>
        <div class="response-header" v-else-if="responseError">
          <span>响应</span>
          <span class="status-badge error">错误</span>
        </div>
        <div class="response-header" v-else>
          <span class="empty-msg">发送请求查看响应</span>
        </div>

        <div class="response-body" v-if="responseError">
          <pre class="error-text">{{ responseError }}</pre>
        </div>
        <div class="response-body" v-else-if="response && responseTab === 'body'">
          <div class="json-tree" v-if="parsedJson !== null">
            <JsonNode :data="parsedJson" :indent="0" />
          </div>
          <pre v-else>{{ response.body }}</pre>
        </div>
        <div class="response-body" v-else-if="response && responseTab === 'headers'">
          <div v-for="(val, key) in response.headers" :key="key" class="resp-header-row">
            <span class="resp-header-key">{{ key }}:</span>
            <span>{{ Array.isArray(val) ? val.join(', ') : val }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'

// === JsonNode recursive component ===
const JsonNode = defineComponent({
  name: 'JsonNode',
  props: {
    data: { required: true },
    indent: { type: Number, default: 0 },
    keyName: { type: String, default: '' }
  },
  setup(props) {
    const collapsed = ref(false)

    return () => {
      const val = props.data as any
      const pad = '  '.repeat(props.indent)
      const padInner = '  '.repeat(props.indent + 1)
      const prefix = props.keyName
        ? [h('span', { class: 'json-key' }, `"${props.keyName}"`), h('span', { class: 'json-colon' }, ': ')]
        : []

      // null
      if (val === null) {
        return h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
          [...prefix, h('span', { class: 'json-null' }, 'null')]
        )
      }

      // string
      if (typeof val === 'string') {
        return h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
          [...prefix, h('span', { class: 'json-string' }, `"${val}"`)]
        )
      }

      // number
      if (typeof val === 'number') {
        return h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
          [...prefix, h('span', { class: 'json-number' }, String(val))]
        )
      }

      // boolean
      if (typeof val === 'boolean') {
        return h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
          [...prefix, h('span', { class: 'json-bool' }, String(val))]
        )
      }

      // array
      if (Array.isArray(val)) {
        if (val.length === 0) {
          return h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
            [...prefix, h('span', { class: 'json-bracket' }, '[]')]
          )
        }
        if (collapsed.value) {
          return h('div', {
            class: 'json-line json-collapsible',
            style: { paddingLeft: props.indent * 16 + 'px' },
            onClick: (e: Event) => { e.stopPropagation(); collapsed.value = false }
          }, [
            h('span', { class: 'json-toggle' }, '\u25B6 '),
            ...prefix,
            h('span', { class: 'json-bracket' }, `[`),
            h('span', { class: 'json-collapsed-hint' }, ` ${val.length} items `),
            h('span', { class: 'json-bracket' }, `]`)
          ])
        }
        return h('div', {}, [
          h('div', {
            class: 'json-line json-collapsible',
            style: { paddingLeft: props.indent * 16 + 'px' },
            onClick: (e: Event) => { e.stopPropagation(); collapsed.value = true }
          }, [
            h('span', { class: 'json-toggle' }, '\u25BC '),
            ...prefix,
            h('span', { class: 'json-bracket' }, '[')
          ]),
          ...val.map((item: any, i: number) =>
            h(JsonNode, { data: item, indent: props.indent + 1, key: i })
          ),
          h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
            [h('span', { class: 'json-bracket' }, ']')]
          )
        ])
      }

      // object
      if (typeof val === 'object') {
        const keys = Object.keys(val)
        if (keys.length === 0) {
          return h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
            [...prefix, h('span', { class: 'json-bracket' }, '{}')]
          )
        }
        if (collapsed.value) {
          return h('div', {
            class: 'json-line json-collapsible',
            style: { paddingLeft: props.indent * 16 + 'px' },
            onClick: (e: Event) => { e.stopPropagation(); collapsed.value = false }
          }, [
            h('span', { class: 'json-toggle' }, '\u25B6 '),
            ...prefix,
            h('span', { class: 'json-bracket' }, `{`),
            h('span', { class: 'json-collapsed-hint' }, ` ${keys.length} keys `),
            h('span', { class: 'json-bracket' }, `}`)
          ])
        }
        return h('div', {}, [
          h('div', {
            class: 'json-line json-collapsible',
            style: { paddingLeft: props.indent * 16 + 'px' },
            onClick: (e: Event) => { e.stopPropagation(); collapsed.value = true }
          }, [
            h('span', { class: 'json-toggle' }, '\u25BC '),
            ...prefix,
            h('span', { class: 'json-bracket' }, '{')
          ]),
          ...keys.map((k) =>
            h(JsonNode, { data: val[k], indent: props.indent + 1, keyName: k, key: k })
          ),
          h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
            [h('span', { class: 'json-bracket' }, '}')]
          )
        ])
      }

      // fallback
      return h('div', { class: 'json-line', style: { paddingLeft: props.indent * 16 + 'px' } },
        [...prefix, h('span', {}, String(val))]
      )
    }
  }
})

// === Main component logic ===
interface HeaderItem {
  key: string
  value: string
}

interface HistoryItem {
  method: string
  url: string
  headers: HeaderItem[]
  body: string
  status: number
  timestamp: number
}

const method = ref('GET')
const url = ref('')
const headers = ref<HeaderItem[]>([{ key: 'Content-Type', value: 'application/json' }])
const body = ref('')
const useToken = ref(true)
const token = ref('')
const activeTab = ref<'headers' | 'body' | 'history'>('headers')
const responseTab = ref<'body' | 'headers'>('body')
const loading = ref(false)
const response = ref<any>(null)
const responseError = ref('')
const history = ref<HistoryItem[]>([])
const copied = ref(false)
let copiedTimeout: ReturnType<typeof setTimeout> | null = null

const HISTORY_KEY = 'api-debug-history'
const TOKEN_KEY = 'api-debug-token'
const MAX_HISTORY = 50

const statusClass = computed(() => {
  if (!response.value) return ''
  const s = response.value.status
  if (s >= 200 && s < 300) return 'success'
  if (s >= 300 && s < 400) return 'warn'
  return 'error'
})

const parsedJson = computed(() => {
  if (!response.value?.body) return null
  try {
    return JSON.parse(response.value.body)
  } catch {
    return null
  }
})

function copyResponse() {
  if (!response.value?.body) return
  let text = response.value.body
  try {
    text = JSON.stringify(JSON.parse(text), null, 2)
  } catch {}
  navigator.clipboard.writeText(text).then(() => {
    copied.value = true
    if (copiedTimeout) clearTimeout(copiedTimeout)
    copiedTimeout = setTimeout(() => { copied.value = false }, 1500)
  }).catch(() => {})
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

async function sendRequest() {
  if (!url.value.trim() || loading.value) return

  loading.value = true
  response.value = null
  responseError.value = ''
  responseTab.value = 'body'

  const reqHeaders: Record<string, string> = {}
  for (const h of headers.value) {
    if (h.key.trim()) {
      reqHeaders[h.key.trim()] = h.value
    }
  }
  if (useToken.value && token.value.trim()) {
    reqHeaders['Authorization'] = 'Bearer ' + token.value.trim()
  }

  try {
    const res = await window.api.httpRequest({
      method: method.value,
      url: url.value.trim(),
      headers: reqHeaders,
      body: body.value
    })

    if (res.error) {
      responseError.value = res.error
    } else {
      response.value = res
    }

    const item: HistoryItem = {
      method: method.value,
      url: url.value.trim(),
      headers: [...headers.value],
      body: body.value,
      status: res.status,
      timestamp: Date.now()
    }
    history.value.unshift(item)
    if (history.value.length > MAX_HISTORY) {
      history.value = history.value.slice(0, MAX_HISTORY)
    }
    saveHistory()
  } catch (err: any) {
    responseError.value = err.message || '请求失败'
  } finally {
    loading.value = false
  }
}

function loadHistory(item: HistoryItem) {
  method.value = item.method
  url.value = item.url
  headers.value = item.headers.length > 0 ? [...item.headers] : [{ key: '', value: '' }]
  body.value = item.body
  activeTab.value = 'headers'
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value))
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ useToken: useToken.value, token: token.value }))
  } catch {}
}

function loadHistoryFromStorage() {
  try {
    const data = localStorage.getItem(HISTORY_KEY)
    if (data) history.value = JSON.parse(data)
    const tokenData = localStorage.getItem(TOKEN_KEY)
    if (tokenData) {
      const t = JSON.parse(tokenData)
      useToken.value = t.useToken ?? true
      token.value = t.token ?? ''
    }
  } catch {}
}

onMounted(() => {
  loadHistoryFromStorage()
})
</script>

<style scoped>
.api-body {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  overflow: hidden;
}

.request-bar {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.method-select {
  background: var(--bg-surface);
  color: var(--accent);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 6px 8px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  outline: none;
  width: 90px;
}

.url-input {
  flex: 1;
  font-family: 'Cascadia Code', 'Consolas', monospace;
}

.token-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.token-check {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
}

.token-check input[type="checkbox"] {
  accent-color: var(--accent);
  cursor: pointer;
}

.token-input {
  flex: 1;
  font-family: 'Cascadia Code', 'Consolas', monospace;
  font-size: 12px;
}

.token-input:disabled {
  opacity: 0.4;
}

.tab-bar {
  display: flex;
  gap: 2px;
  flex-shrink: 0;
}

.tab {
  cursor: pointer;
  padding: 4px 10px;
  border-radius: var(--radius);
  font-size: 12px;
  transition: background 0.15s;
  color: var(--text-secondary);
}

.tab:hover {
  background: var(--bg-hover);
}

.tab.active {
  background: var(--accent);
  color: var(--bg-primary);
}

.tab-content {
  flex-shrink: 0;
  max-height: 150px;
  overflow-y: auto;
  padding: 4px 0;
}

.kv-row {
  display: flex;
  gap: 4px;
  margin-bottom: 4px;
}

.kv-input {
  flex: 1;
  padding: 4px 8px;
  font-size: 12px;
}

.kv-del {
  padding: 4px 8px;
  font-size: 12px;
  color: var(--error);
  background: transparent;
  border: none;
  cursor: pointer;
}

.kv-del:hover {
  background: var(--bg-hover);
}

.body-textarea {
  width: 100%;
  height: 100px;
  font-size: 12px;
  line-height: 1.5;
}

.history-list {
  max-height: 180px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border-radius: var(--radius);
  cursor: pointer;
  font-size: 12px;
  margin-bottom: 2px;
}

.history-item:hover {
  background: var(--bg-hover);
}

.method-tag {
  font-weight: 700;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 3px;
  min-width: 42px;
  text-align: center;
}

.method-tag.get { color: var(--success); }
.method-tag.post { color: var(--warning); }
.method-tag.put { color: var(--accent); }
.method-tag.delete { color: var(--error); }
.method-tag.patch { color: #f5c2e7; }

.history-url {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-primary);
  font-family: 'Cascadia Code', monospace;
}

.history-status {
  color: var(--text-muted);
}

.history-time {
  color: var(--text-muted);
  font-size: 11px;
}

.empty-msg {
  color: var(--text-muted);
  text-align: center;
  padding: 16px 0;
  font-size: 13px;
}

.response-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-top: 1px solid var(--border);
  padding-top: 6px;
}

.response-header {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  padding-bottom: 6px;
  font-size: 13px;
}

.status-badge {
  font-weight: 700;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 3px;
}

.status-badge.success { color: var(--success); background: rgba(166,227,161,0.1); }
.status-badge.warn { color: var(--warning); background: rgba(249,226,175,0.1); }
.status-badge.error { color: var(--error); background: rgba(243,139,168,0.1); }

.response-time {
  color: var(--text-muted);
  font-size: 12px;
}

.copy-btn {
  padding: 2px 10px;
  font-size: 11px;
  cursor: pointer;
}

.response-body {
  flex: 1;
  overflow: auto;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  padding: 8px;
}

.response-body pre {
  font-family: 'Cascadia Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
  color: var(--text-primary);
}

.error-text {
  color: var(--error) !important;
}

.resp-header-row {
  font-size: 12px;
  padding: 2px 0;
  font-family: 'Cascadia Code', monospace;
}

.resp-header-key {
  color: var(--accent);
  margin-right: 8px;
}

/* JSON Tree styles */
.json-tree {
  font-family: 'Cascadia Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.6;
}

.json-tree :deep(.json-line) {
  white-space: nowrap;
}

.json-tree :deep(.json-collapsible) {
  cursor: pointer;
}

.json-tree :deep(.json-collapsible:hover) {
  background: var(--bg-hover);
  border-radius: 2px;
}

.json-tree :deep(.json-toggle) {
  color: var(--text-muted);
  font-size: 10px;
  display: inline-block;
  width: 14px;
  user-select: none;
}

.json-tree :deep(.json-key) {
  color: var(--accent);
}

.json-tree :deep(.json-colon) {
  color: var(--text-muted);
}

.json-tree :deep(.json-string) {
  color: var(--success);
}

.json-tree :deep(.json-number) {
  color: #fab387;
}

.json-tree :deep(.json-bool) {
  color: #f5c2e7;
}

.json-tree :deep(.json-null) {
  color: var(--text-muted);
  font-style: italic;
}

.json-tree :deep(.json-bracket) {
  color: var(--text-secondary);
}

.json-tree :deep(.json-collapsed-hint) {
  color: var(--text-muted);
  font-style: italic;
  font-size: 11px;
}
</style>

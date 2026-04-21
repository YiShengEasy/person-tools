<template>
  <div class="workspace-panel">
    <div class="workspace-header">
      <span
        :class="['tab', { active: activeTab === 'json' }]"
        @click="activeTab = 'json'"
      >JSON 工具</span>
      <span
        :class="['tab', { active: activeTab === 'timestamp' }]"
        @click="activeTab = 'timestamp'"
      >时间戳转换</span>
    </div>
    <div class="workspace-body tool-body">
      <!-- JSON Tool -->
      <div v-if="activeTab === 'json'" class="json-tool">
        <textarea
          v-model="jsonInput"
          placeholder="在此粘贴 JSON..."
          class="json-textarea"
        ></textarea>
        <div class="btn-row">
          <button class="primary" @click="formatJson">格式化</button>
          <button @click="compressJson">压缩</button>
          <button @click="jsonInput = ''; jsonError = ''">清空</button>
        </div>
        <div v-if="jsonError" class="json-error">{{ jsonError }}</div>
      </div>

      <!-- Timestamp Tool -->
      <div v-if="activeTab === 'timestamp'" class="ts-tool">
        <div class="ts-section">
          <label>时间戳 → 日期时间</label>
          <div class="ts-row">
            <input
              v-model="tsInput"
              placeholder="输入10位时间戳"
              @keyup.enter="tsToDate"
            />
            <button class="primary" @click="tsToDate">转换</button>
          </div>
          <div v-if="tsResult" class="ts-result">{{ tsResult }}</div>
          <div v-if="tsError" class="json-error">{{ tsError }}</div>
        </div>

        <div class="ts-section">
          <label>日期时间 → 时间戳</label>
          <div class="ts-row">
            <input
              v-model="dateInput"
              placeholder="如: 2025-01-01 12:00:00"
              @keyup.enter="dateToTs"
            />
            <button class="primary" @click="dateToTs">转换</button>
          </div>
          <div v-if="dateResult" class="ts-result">{{ dateResult }}</div>
          <div v-if="dateError" class="json-error">{{ dateError }}</div>
        </div>

        <div class="ts-section">
          <button @click="fillNow">获取当前时间戳</button>
          <span v-if="nowTs" class="ts-result" style="margin-left: 10px;">{{ nowTs }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import dayjs from 'dayjs'

const activeTab = ref<'json' | 'timestamp'>('json')

// JSON tool
const jsonInput = ref('')
const jsonError = ref('')

function formatJson() {
  jsonError.value = ''
  try {
    const obj = JSON.parse(jsonInput.value)
    jsonInput.value = JSON.stringify(obj, null, 2)
  } catch (e: any) {
    jsonError.value = '解析错误: ' + e.message
  }
}

function compressJson() {
  jsonError.value = ''
  try {
    const obj = JSON.parse(jsonInput.value)
    jsonInput.value = JSON.stringify(obj)
  } catch (e: any) {
    jsonError.value = '解析错误: ' + e.message
  }
}

// Timestamp tool
const tsInput = ref('')
const tsResult = ref('')
const tsError = ref('')
const dateInput = ref('')
const dateResult = ref('')
const dateError = ref('')
const nowTs = ref('')

function tsToDate() {
  tsError.value = ''
  tsResult.value = ''
  const num = Number(tsInput.value.trim())
  if (isNaN(num)) {
    tsError.value = '请输入有效的数字'
    return
  }
  if (String(Math.floor(num)).length === 13) {
    tsError.value = '看起来是13位毫秒时间戳，已自动转换为秒'
    tsResult.value = dayjs(num).format('YYYY-MM-DD HH:mm:ss')
    return
  }
  tsResult.value = dayjs.unix(num).format('YYYY-MM-DD HH:mm:ss')
}

function dateToTs() {
  dateError.value = ''
  dateResult.value = ''
  const d = dayjs(dateInput.value.trim())
  if (!d.isValid()) {
    dateError.value = '请输入有效的日期时间格式'
    return
  }
  dateResult.value = String(d.unix())
}

function fillNow() {
  nowTs.value = String(dayjs().unix())
  tsInput.value = nowTs.value
}
</script>

<style scoped>
.tool-body {
  padding: 12px;
}

.tab {
  cursor: pointer;
  padding: 4px 12px;
  border-radius: var(--radius);
  transition: background 0.15s;
}

.tab:hover {
  background: var(--bg-hover);
}

.tab.active {
  background: var(--accent);
  color: var(--bg-primary);
}

.json-tool {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.json-textarea {
  width: 100%;
  flex: 1;
  min-height: 120px;
  font-family: 'Cascadia Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  resize: none;
}

.btn-row {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.json-error {
  margin-top: 8px;
  color: var(--error);
  font-size: 12px;
}

.ts-tool {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ts-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ts-section label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.ts-row {
  display: flex;
  gap: 8px;
}

.ts-row input {
  flex: 1;
}

.ts-result {
  font-family: 'Cascadia Code', 'Consolas', monospace;
  font-size: 14px;
  color: var(--success);
  padding: 4px 0;
}
</style>

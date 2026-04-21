<template>
  <div class="workspace-panel">
    <div class="workspace-header">
      <span>终端</span>
      <select v-model="shellType" @change="reconnect" class="shell-select">
        <option value="wsl-ubuntu">WSL Ubuntu</option>
        <option value="powershell">PowerShell</option>
        <option value="cmd">CMD</option>
      </select>
      <span class="header-tip">选中自动复制 | 右键粘贴</span>
      <button v-if="exited" @click="reconnect" style="margin-left: auto; padding: 2px 10px; font-size: 12px;">
        重新连接
      </button>
    </div>
    <div class="workspace-body terminal-container" ref="containerRef"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'

const containerRef = ref<HTMLElement>()
const exited = ref(false)
const shellType = ref('wsl-ubuntu')

let terminal: Terminal | null = null
let fitAddon: FitAddon | null = null
let cleanupData: (() => void) | null = null
let cleanupExit: (() => void) | null = null
let resizeObserver: ResizeObserver | null = null
let resizeTimeout: ReturnType<typeof setTimeout> | null = null

function initTerminal() {
  if (!containerRef.value) return

  exited.value = false

  terminal = new Terminal({
    cursorBlink: true,
    fontSize: 14,
    fontFamily: "'Cascadia Code', 'Consolas', 'Courier New', monospace",
    convertEol: true,
    theme: {
      background: '#1e1e2e',
      foreground: '#cdd6f4',
      cursor: '#f5e0dc',
      selectionBackground: '#45475a',
      black: '#45475a',
      red: '#f38ba8',
      green: '#a6e3a1',
      yellow: '#f9e2af',
      blue: '#89b4fa',
      magenta: '#f5c2e7',
      cyan: '#94e2d5',
      white: '#bac2de',
      brightBlack: '#585b70',
      brightRed: '#f38ba8',
      brightGreen: '#a6e3a1',
      brightYellow: '#f9e2af',
      brightBlue: '#89b4fa',
      brightMagenta: '#f5c2e7',
      brightCyan: '#94e2d5',
      brightWhite: '#a6adc8'
    }
  })

  fitAddon = new FitAddon()
  terminal.loadAddon(fitAddon)
  terminal.open(containerRef.value)

  setTimeout(() => fitAddon!.fit(), 50)

  // 选中自动复制
  terminal.onSelectionChange(() => {
    const sel = terminal?.getSelection()
    if (sel) {
      navigator.clipboard.writeText(sel).catch(() => {})
    }
  })

  // 右键粘贴
  containerRef.value.addEventListener('contextmenu', async (e) => {
    e.preventDefault()
    try {
      const text = await navigator.clipboard.readText()
      if (text) window.api.terminalInput(text)
    } catch (_) {}
  })

  terminal.onData((data) => {
    window.api.terminalInput(data)
  })

  terminal.onResize(({ cols, rows }) => {
    window.api.terminalResize(cols, rows)
  })

  cleanupData = window.api.onTerminalData((data) => {
    terminal?.write(data)
  })

  cleanupExit = window.api.onTerminalExit(() => {
    exited.value = true
  })

  resizeObserver = new ResizeObserver(() => {
    if (resizeTimeout) clearTimeout(resizeTimeout)
    resizeTimeout = setTimeout(() => fitAddon?.fit(), 100)
  })
  resizeObserver.observe(containerRef.value)

  window.api.terminalCreate(shellType.value)
}

function reconnect() {
  cleanupData?.()
  cleanupExit?.()
  cleanupData = null
  cleanupExit = null
  if (terminal) {
    terminal.dispose()
    terminal = null
  }
  if (containerRef.value) {
    containerRef.value.innerHTML = ''
  }
  initTerminal()
}

onMounted(() => {
  initTerminal()
})

onUnmounted(() => {
  cleanupData?.()
  cleanupExit?.()
  resizeObserver?.disconnect()
  if (resizeTimeout) clearTimeout(resizeTimeout)
  terminal?.dispose()
})
</script>

<style scoped>
.terminal-container {
  background: #1e1e2e;
  padding: 4px;
}

.terminal-container :deep(.xterm) {
  height: 100%;
}

.terminal-container :deep(.xterm-viewport) {
  overflow-y: auto !important;
}

.shell-select {
  background: var(--bg-surface);
  color: var(--text-primary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 2px 6px;
  font-size: 12px;
  cursor: pointer;
  outline: none;
}

.header-tip {
  font-size: 11px;
  color: var(--text-muted);
  margin-left: 8px;
}
</style>

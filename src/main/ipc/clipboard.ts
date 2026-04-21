import { ipcMain, clipboard, BrowserWindow } from 'electron'

let clipboardTimer: ReturnType<typeof setInterval> | null = null
let lastText = ''
let skipNextChange = false
let entryId = 0

export function setupClipboardIPC(win: BrowserWindow): void {
  // Start polling clipboard
  lastText = clipboard.readText() || ''

  clipboardTimer = setInterval(() => {
    if (win.isDestroyed()) {
      if (clipboardTimer) {
        clearInterval(clipboardTimer)
        clipboardTimer = null
      }
      return
    }

    const text = clipboard.readText()
    if (text && text !== lastText) {
      if (skipNextChange) {
        skipNextChange = false
        lastText = text
        return
      }
      lastText = text
      entryId++
      win.webContents.send('clipboard:change', {
        id: entryId,
        text: text.length > 10000 ? text.substring(0, 10000) : text,
        time: Date.now()
      })
    }
  }, 500)

  ipcMain.on('clipboard:write', (_event, text: string) => {
    skipNextChange = true
    clipboard.writeText(text)
  })

  win.on('closed', () => {
    if (clipboardTimer) {
      clearInterval(clipboardTimer)
      clipboardTimer = null
    }
  })
}

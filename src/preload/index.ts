import { contextBridge, ipcRenderer } from 'electron'

export interface ClipboardEntry {
  id: number
  text: string
  time: number
}

const api = {
  // Terminal
  terminalCreate: (shellType?: string) => ipcRenderer.send('terminal:create', shellType),
  terminalInput: (data: string) => ipcRenderer.send('terminal:input', data),
  terminalResize: (cols: number, rows: number) =>
    ipcRenderer.send('terminal:resize', cols, rows),
  onTerminalData: (callback: (data: string) => void) => {
    const handler = (_event: any, data: string) => callback(data)
    ipcRenderer.on('terminal:data', handler)
    return () => { ipcRenderer.removeListener('terminal:data', handler) }
  },
  onTerminalExit: (callback: () => void) => {
    const handler = () => callback()
    ipcRenderer.on('terminal:exit', handler)
    return () => { ipcRenderer.removeListener('terminal:exit', handler) }
  },

  // Clipboard
  clipboardWrite: (text: string) => ipcRenderer.send('clipboard:write', text),
  onClipboardChange: (callback: (entry: ClipboardEntry) => void) => {
    const handler = (_event: any, entry: ClipboardEntry) => callback(entry)
    ipcRenderer.on('clipboard:change', handler)
    return () => { ipcRenderer.removeListener('clipboard:change', handler) }
  },

  // HTTP Debug
  httpRequest: (req: { method: string; url: string; headers: Record<string, string>; body: string }) =>
    ipcRenderer.invoke('http:request', req)
}

contextBridge.exposeInMainWorld('api', api)

export type ElectronAPI = typeof api

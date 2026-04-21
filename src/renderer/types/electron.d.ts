export {}

interface ClipboardEntry {
  id: number
  text: string
  time: number
}

declare global {
  interface Window {
    api: {
      terminalCreate: (shellType?: string) => void
      terminalInput: (data: string) => void
      terminalResize: (cols: number, rows: number) => void
      onTerminalData: (callback: (data: string) => void) => () => void
      onTerminalExit: (callback: () => void) => () => void
      clipboardWrite: (text: string) => void
      onClipboardChange: (callback: (entry: ClipboardEntry) => void) => () => void
      httpRequest: (req: {
        method: string
        url: string
        headers: Record<string, string>
        body: string
      }) => Promise<{
        status: number
        statusText: string
        headers: Record<string, string | string[]>
        body: string
        time: number
        error?: string
      }>
    }
  }
}

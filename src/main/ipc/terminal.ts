import { ipcMain, BrowserWindow } from 'electron'
import { spawn, ChildProcess } from 'child_process'

let shellProcess: ChildProcess | null = null

export function setupTerminalIPC(win: BrowserWindow): void {
  ipcMain.on('terminal:create', (_event, shellType?: string) => {
    if (shellProcess) {
      try { shellProcess.kill() } catch (_) {}
      shellProcess = null
    }

    let cmd: string
    let args: string[]

    if (shellType === 'powershell') {
      cmd = 'powershell.exe'
      args = ['-NoLogo', '-NoExit']
    } else if (shellType === 'cmd') {
      cmd = 'cmd.exe'
      args = []
    } else {
      // WSL Ubuntu - 用 sh 作为 wrapper 来保持进程存活
      // 通过 script 命令模拟 PTY
      cmd = 'wsl.exe'
      args = ['-d', 'Ubuntu', '--', 'script', '-q', '/dev/null', '-c', 'bash -l']
    }

    try {
      shellProcess = spawn(cmd, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
        env: {
          ...process.env,
          TERM: 'xterm-256color'
        }
      })

      // WSL 启动后检测密码提示，自动输入
      let autoLoginDone = false
      const WSL_PASSWORD = process.env.WSL_PASSWORD || ''

      shellProcess.stdout?.setEncoding('utf-8')
      shellProcess.stderr?.setEncoding('utf-8')

      shellProcess.stdout?.on('data', (data: string) => {
        if (!win.isDestroyed()) {
          win.webContents.send('terminal:data', data)
        }
        // 检测到密码提示时自动输入
        if (!autoLoginDone && data.includes('password')) {
          autoLoginDone = true
          setTimeout(() => {
            if (shellProcess?.stdin?.writable) {
              shellProcess.stdin.write(WSL_PASSWORD + '\n')
            }
          }, 200)
        }
      })

      shellProcess.stderr?.on('data', (data: string) => {
        if (!win.isDestroyed()) {
          win.webContents.send('terminal:data', data)
        }
        if (!autoLoginDone && data.includes('password')) {
          autoLoginDone = true
          setTimeout(() => {
            if (shellProcess?.stdin?.writable) {
              shellProcess.stdin.write(WSL_PASSWORD + '\n')
            }
          }, 200)
        }
      })

      shellProcess.on('exit', (code) => {
        shellProcess = null
        if (!win.isDestroyed()) {
          win.webContents.send('terminal:data',
            `\r\n\x1b[33m[终端已退出，退出码: ${code}]\x1b[0m\r\n`)
          win.webContents.send('terminal:exit')
        }
      })

      shellProcess.on('error', (err) => {
        shellProcess = null
        if (!win.isDestroyed()) {
          win.webContents.send('terminal:data',
            `\r\n\x1b[31m错误: 无法启动终端 - ${err.message}\x1b[0m\r\n`)
          win.webContents.send('terminal:exit')
        }
      })
    } catch (err: any) {
      if (!win.isDestroyed()) {
        win.webContents.send('terminal:data',
          `\r\n\x1b[31m错误: ${err.message}\x1b[0m\r\n`)
        win.webContents.send('terminal:exit')
      }
    }
  })

  ipcMain.on('terminal:input', (_event, data: string) => {
    if (shellProcess && shellProcess.stdin?.writable) {
      shellProcess.stdin.write(data)
    }
  })

  ipcMain.on('terminal:resize', (_event, _cols: number, _rows: number) => {
    // resize not fully supported without node-pty
  })

  win.on('closed', () => {
    if (shellProcess) {
      try { shellProcess.kill() } catch (_) {}
      shellProcess = null
    }
  })
}

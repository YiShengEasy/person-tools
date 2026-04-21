import { ipcMain } from 'electron'
import http from 'http'
import https from 'https'
import { URL } from 'url'

interface HttpRequest {
  method: string
  url: string
  headers: Record<string, string>
  body: string
}

interface HttpResponse {
  status: number
  statusText: string
  headers: Record<string, string | string[]>
  body: string
  time: number
  error?: string
}

export function setupHttpDebugIPC(): void {
  ipcMain.handle('http:request', async (_event, req: HttpRequest): Promise<HttpResponse> => {
    const start = Date.now()

    try {
      const parsedUrl = new URL(req.url)
      const isHttps = parsedUrl.protocol === 'https:'
      const lib = isHttps ? https : http

      const result = await new Promise<HttpResponse>((resolve) => {
        const options: http.RequestOptions = {
          method: req.method,
          hostname: parsedUrl.hostname,
          port: parsedUrl.port || (isHttps ? 443 : 80),
          path: parsedUrl.pathname + parsedUrl.search,
          headers: req.headers,
          timeout: 30000,
          rejectUnauthorized: false
        }

        const request = lib.request(options, (res) => {
          const chunks: Buffer[] = []
          res.on('data', (chunk: Buffer) => chunks.push(chunk))
          res.on('end', () => {
            const body = Buffer.concat(chunks).toString('utf-8')
            const headers: Record<string, string | string[]> = {}
            for (const [key, value] of Object.entries(res.headers)) {
              if (value !== undefined) {
                headers[key] = value
              }
            }
            resolve({
              status: res.statusCode || 0,
              statusText: res.statusMessage || '',
              headers,
              body,
              time: Date.now() - start
            })
          })
        })

        request.on('error', (err) => {
          resolve({
            status: 0,
            statusText: '',
            headers: {},
            body: '',
            time: Date.now() - start,
            error: err.message
          })
        })

        request.on('timeout', () => {
          request.destroy()
          resolve({
            status: 0,
            statusText: '',
            headers: {},
            body: '',
            time: Date.now() - start,
            error: '请求超时 (30s)'
          })
        })

        if (req.body && ['POST', 'PUT', 'PATCH'].includes(req.method)) {
          request.write(req.body)
        }
        request.end()
      })

      return result
    } catch (err: any) {
      return {
        status: 0,
        statusText: '',
        headers: {},
        body: '',
        time: Date.now() - start,
        error: err.message || '请求失败'
      }
    }
  })
}

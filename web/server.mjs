/**
 * Máy chủ demo cho ChefGuard.
 *
 * - Phục vụ thư mục dist/ (bản build).
 * - Proxy /api/veryfi sang Veryfi vì API của họ không gửi header CORS,
 *   nên trình duyệt không gọi thẳng được. Khoá nằm ở server, không lộ ra client.
 *
 * Chạy: npm start  (build rồi mở cổng 4173)
 * Biến môi trường: VERYFI_USERNAME, VERYFI_API_KEY, VERYFI_CLIENT_ID
 * hoặc đặt trong tệp .env.local cùng thư mục.
 */

import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { createReadStream, existsSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DIST = join(ROOT, 'dist')
const PORT = Number(process.env.PORT || 4173)
const HOST = process.env.HOST || '0.0.0.0'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
}

async function loadEnvFile() {
  const path = join(ROOT, '.env.local')
  if (!existsSync(path)) return
  const text = await readFile(path, 'utf8')
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    const value = line
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '')
    if (key && process.env[key] === undefined) process.env[key] = value
  }
}

function veryfiConfig() {
  return {
    username: process.env.VERYFI_USERNAME?.trim() ?? '',
    apiKey: process.env.VERYFI_API_KEY?.trim() ?? '',
    clientId: process.env.VERYFI_CLIENT_ID?.trim() ?? '',
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

async function handleVeryfi(req, res) {
  const { username, apiKey, clientId } = veryfiConfig()
  if (!username || !apiKey) {
    sendJson(res, 503, {
      message:
        'Máy chủ chưa có khoá Veryfi. Điền VERYFI_USERNAME, VERYFI_API_KEY, VERYFI_CLIENT_ID vào .env.local rồi chạy lại npm start.',
    })
    return
  }

  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = Buffer.concat(chunks)

  let upstream
  try {
    upstream = await fetch('https://api.veryfi.com/api/v8/partner/documents/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `apikey ${username}:${apiKey}`,
        'CLIENT-ID': clientId || username,
      },
      body,
    })
  } catch (cause) {
    sendJson(res, 502, { message: `Không gọi được Veryfi: ${cause.message}` })
    return
  }

  const text = await upstream.text()
  res.writeHead(upstream.status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(text)
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`)
  const requested = decodeURIComponent(url.pathname)
  const safe = normalize(requested).replace(/^(\.\.[/\\])+/, '')
  let filePath = join(DIST, safe)

  try {
    const info = await stat(filePath)
    if (info.isDirectory()) filePath = join(filePath, 'index.html')
  } catch {
    // SPA: mọi đường dẫn không phải tệp thì trả index.html.
    filePath = join(DIST, 'index.html')
  }

  try {
    const info = await stat(filePath)
    if (!info.isFile()) throw new Error('not a file')
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath)] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': filePath.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600',
    })
    createReadStream(filePath).pipe(res)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found. Chạy npm run build trước.')
  }
}

await loadEnvFile()

const server = createServer(async (req, res) => {
  const url = req.url ?? '/'

  if (url.startsWith('/api/veryfi')) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'content-type',
      })
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { message: 'Chỉ nhận POST.' })
      return
    }
    await handleVeryfi(req, res)
    return
  }

  if (url.startsWith('/api/ocr-status')) {
    const { username, apiKey } = veryfiConfig()
    sendJson(res, 200, { veryfi: Boolean(username && apiKey) })
    return
  }

  await serveStatic(req, res)
})

server.listen(PORT, HOST, () => {
  const { username, apiKey } = veryfiConfig()
  console.log(`ChefGuard chạy tại http://localhost:${PORT}`)
  console.log(`Veryfi proxy: ${username && apiKey ? 'đã có khoá' : 'chưa có khoá (.env.local)'}`)
})

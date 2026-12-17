import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(__dirname, 'dist')
const DATA_DIR = path.join(__dirname, 'data')
const SESSION_FILE = path.join(DATA_DIR, 'house-session.json')
const PORT = Number(process.env.PORT) || 3000
const HOST = '0.0.0.0'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function seedSessionFromEnv() {
  const jwt = (process.env.HOUSE_JWT || process.env.VITE_USER_JWT || '').trim()
  if (!jwt) return
  if (fs.existsSync(SESSION_FILE)) return

  const userId = (
    process.env.HOUSE_USER_ID ||
    process.env.VITE_USER_ID ||
    process.env.VITE_USER_UUID ||
    'house'
  ).trim()

  fs.mkdirSync(DATA_DIR, { recursive: true })
  const session = {
    appToken: (process.env.HOUSE_APP_TOKEN || '').trim(),
    jwt,
    user: {
      id: userId,
      uuid: (process.env.VITE_USER_UUID || userId).trim(),
      name: (process.env.VITE_USER_NAME || 'בית').trim(),
    },
    savedAt: new Date().toISOString(),
  }
  fs.writeFileSync(SESSION_FILE, JSON.stringify(session, null, 2), 'utf8')
  console.log('[server] seeded house-session from env')
}

async function handleHouseSession(req, res) {
  if (req.method === 'GET') {
    if (!fs.existsSync(SESSION_FILE)) {
      sendJson(res, 200, { session: null })
      return
    }
    const parsed = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'))
    sendJson(res, 200, { session: parsed })
    return
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const raw = await readBody(req)
    const body = JSON.parse(raw)
    if (!body?.jwt || !body?.user?.id) {
      sendJson(res, 400, { error: 'missing jwt or user.id' })
      return
    }
    fs.mkdirSync(DATA_DIR, { recursive: true })
    const saved = {
      appToken: body.appToken ?? '',
      jwt: body.jwt,
      user: body.user,
      savedAt: new Date().toISOString(),
    }
    fs.writeFileSync(SESSION_FILE, JSON.stringify(saved, null, 2), 'utf8')
    sendJson(res, 200, { session: saved })
    return
  }

  if (req.method === 'DELETE') {
    if (fs.existsSync(SESSION_FILE)) fs.unlinkSync(SESSION_FILE)
    sendJson(res, 200, { session: null })
    return
  }

  sendJson(res, 405, { error: 'method not allowed' })
}

function safeJoin(root, requestPath) {
  const decoded = decodeURIComponent(requestPath.split('?')[0])
  const cleaned = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '')
  const full = path.join(root, cleaned)
  if (!full.startsWith(root)) return null
  return full
}

function serveStatic(req, res) {
  const urlPath = req.url?.split('?')[0] || '/'
  let filePath = safeJoin(DIST, urlPath === '/' ? '/index.html' : urlPath)
  if (!filePath) {
    res.writeHead(403).end('Forbidden')
    return
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, 'index.html')
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404).end('Not found')
    return
  }

  const ext = path.extname(filePath)
  const type = MIME[ext] || 'application/octet-stream'
  const data = fs.readFileSync(filePath)
  res.writeHead(200, {
    'Content-Type': type,
    'Cache-Control':
      ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  })
  res.end(data)
}

seedSessionFromEnv()

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url?.split('?')[0] || '/'
    if (url === '/healthz') {
      sendJson(res, 200, { ok: true })
      return
    }
    if (url === '/api/house-session') {
      await handleHouseSession(req, res)
      return
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      serveStatic(req, res)
      return
    }
    res.writeHead(405).end('Method not allowed')
  } catch (err) {
    console.error('[server]', err)
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'server error',
    })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`[server] listening on http://${HOST}:${PORT}`)
})

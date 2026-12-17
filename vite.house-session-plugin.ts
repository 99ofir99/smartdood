import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'

type HouseSessionFile = {
  appToken: string
  jwt: string
  user: {
    id: string
    uuid?: string
    name?: string
    mobile?: string
    email?: string
  }
  savedAt: string
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(Buffer.from(c)))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
): void {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

/**
 * Shared house session for all devices on this Vite server.
 * One SMS login writes here; every browser reads the same credentials.
 */
export function houseSessionPlugin(root = process.cwd()): Plugin {
  const dataDir = path.join(root, 'data')
  const filePath = path.join(dataDir, 'house-session.json')

  return {
    name: 'house-session',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0]
        if (url !== '/api/house-session') {
          next()
          return
        }

        try {
          if (req.method === 'GET') {
            if (!fs.existsSync(filePath)) {
              sendJson(res, 200, { session: null })
              return
            }
            const raw = fs.readFileSync(filePath, 'utf8')
            const parsed = JSON.parse(raw) as HouseSessionFile
            sendJson(res, 200, { session: parsed })
            return
          }

          if (req.method === 'PUT' || req.method === 'POST') {
            const raw = await readBody(req)
            const body = JSON.parse(raw) as HouseSessionFile
            if (!body?.jwt || !body?.user?.id) {
              sendJson(res, 400, { error: 'missing jwt or user.id' })
              return
            }
            fs.mkdirSync(dataDir, { recursive: true })
            const saved: HouseSessionFile = {
              appToken: body.appToken ?? '',
              jwt: body.jwt,
              user: body.user,
              savedAt: new Date().toISOString(),
            }
            fs.writeFileSync(filePath, JSON.stringify(saved, null, 2), 'utf8')
            sendJson(res, 200, { session: saved })
            return
          }

          if (req.method === 'DELETE') {
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath)
            }
            sendJson(res, 200, { session: null })
            return
          }

          sendJson(res, 405, { error: 'method not allowed' })
        } catch (err) {
          sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'house session error',
          })
        }
      })
    },
  }
}

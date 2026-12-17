/**
 * Vercel serverless: shared house session.
 * GET returns env-seeded session when no runtime store is available.
 * PUT/DELETE keep a process-local cache (best-effort on serverless).
 */

/** @type {Record<string, unknown> | null} */
let memorySession = null

function sessionFromEnv() {
  const jwt = (process.env.HOUSE_JWT || process.env.VITE_USER_JWT || '').trim()
  if (!jwt) return null
  const id = (
    process.env.HOUSE_USER_ID ||
    process.env.VITE_USER_ID ||
    process.env.VITE_USER_UUID ||
    'house'
  ).trim()
  return {
    appToken: (process.env.HOUSE_APP_TOKEN || '').trim(),
    jwt,
    user: {
      id,
      uuid: (process.env.VITE_USER_UUID || id).trim(),
      name: (process.env.VITE_USER_NAME || 'בית').trim(),
    },
    savedAt: new Date().toISOString(),
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')

  try {
    if (req.method === 'GET') {
      const session = memorySession || sessionFromEnv()
      res.status(200).json({ session })
      return
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = await readBody(req)
      if (!body?.jwt || !body?.user?.id) {
        res.status(400).json({ error: 'missing jwt or user.id' })
        return
      }
      memorySession = {
        appToken: body.appToken ?? '',
        jwt: body.jwt,
        user: body.user,
        savedAt: new Date().toISOString(),
      }
      res.status(200).json({ session: memorySession })
      return
    }

    if (req.method === 'DELETE') {
      memorySession = null
      res.status(200).json({ session: null })
      return
    }

    res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'house session error',
    })
  }
}

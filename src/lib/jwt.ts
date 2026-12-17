/** Decode JWT payload claims without verifying signature (client config only). */

export type JwtClaims = {
  sub?: string
  user_id?: string
  userId?: string
  uuid?: string
  id?: string
  name?: string
  [key: string]: unknown
}

function base64UrlToJson(segment: string): JwtClaims | null {
  try {
    const padded = segment.replace(/-/g, '+').replace(/_/g, '/')
    const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
    const json = atob(padded + pad)
    return JSON.parse(json) as JwtClaims
  } catch {
    return null
  }
}

export function decodeJwtClaims(jwt: string): JwtClaims | null {
  const parts = jwt.trim().split('.')
  if (parts.length < 2) return null
  return base64UrlToJson(parts[1]!)
}

export function userIdFromJwt(jwt: string): string | null {
  const claims = decodeJwtClaims(jwt)
  if (!claims) return null
  const candidate =
    claims.sub ?? claims.user_id ?? claims.userId ?? claims.uuid ?? claims.id
  return typeof candidate === 'string' && candidate.length > 0 ? candidate : null
}

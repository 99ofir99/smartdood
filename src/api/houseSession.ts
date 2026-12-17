import type { AuthSession } from '../types/api.ts'

type HouseSessionPayload = AuthSession & { savedAt?: string }

export async function fetchHouseSession(): Promise<AuthSession | null> {
  const res = await fetch('/api/house-session', { cache: 'no-store' })
  if (!res.ok) return null
  const data = (await res.json()) as { session: HouseSessionPayload | null }
  if (!data.session?.jwt || !data.session.user?.id) return null
  return {
    appToken: data.session.appToken,
    jwt: data.session.jwt,
    user: data.session.user,
  }
}

export async function saveHouseSession(session: AuthSession): Promise<void> {
  const res = await fetch('/api/house-session', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(session),
  })
  if (!res.ok) {
    throw new Error('שמירת חיבור הבית נכשלה')
  }
}

export async function clearHouseSession(): Promise<void> {
  await fetch('/api/house-session', { method: 'DELETE' })
}

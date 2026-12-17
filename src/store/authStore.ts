import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as api from '../api/smartgradeApi.ts'
import {
  clearHouseSession,
  fetchHouseSession,
  saveHouseSession,
} from '../api/houseSession.ts'
import { apiConfig, hasHouseCredentials } from '../api/config.ts'
import { setAuthGetters } from '../api/http.ts'
import { decodeJwtClaims, userIdFromJwt } from '../lib/jwt.ts'
import type { AuthSession, User } from '../types/api.ts'

type AuthState = {
  session: AuthSession | null
  appTokenCache: string | null
  ready: boolean
  /** True when this browser is using the shared house session file. */
  usingHouseSession: boolean
  ensureAppToken: () => Promise<string>
  /** Official SMS OTP — then saves for every device on this server. */
  loginWithSmsCode: (code: string, mobile?: string) => Promise<void>
  requestSms: (mobile: string) => Promise<void>
  connectWithJwt: (jwt: string, userId?: string) => Promise<void>
  bootstrapHouseSession: () => Promise<boolean>
  /** Clears shared house credentials — next visitor must SMS again. */
  disconnectHouse: () => Promise<void>
  logout: () => void
}

function applyAuthGetters(session: AuthSession | null, appTokenCache: string | null): void {
  setAuthGetters({
    getAppToken: () => session?.appToken ?? appTokenCache,
    getJwt: () => session?.jwt ?? null,
  })
}

function buildUser(jwt: string, explicitId?: string, fallback?: Partial<User>): User {
  const claims = decodeJwtClaims(jwt)
  const id =
    explicitId?.trim() ||
    userIdFromJwt(jwt) ||
    (typeof claims?.usr === 'number' ? String(claims.usr) : undefined) ||
    (typeof claims?.usr === 'string' ? claims.usr : undefined) ||
    apiConfig.houseUserId ||
    fallback?.id ||
    'house'
  return {
    id,
    uuid: fallback?.uuid || apiConfig.houseUserUuid || id,
    name:
      fallback?.name ||
      apiConfig.houseUserName ||
      (typeof claims?.name === 'string' ? claims.name : 'בית'),
    mobile:
      fallback?.mobile ||
      (typeof claims?.sub === 'string' ? claims.sub : undefined),
    email:
      fallback?.email ||
      (typeof claims?.email === 'string' ? claims.email : undefined),
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      applyAuthGetters(null, null)

      return {
        session: null,
        appTokenCache: null,
        ready: false,
        usingHouseSession: false,

        async ensureAppToken() {
          const { session, appTokenCache } = get()
          const existing = session?.appToken ?? appTokenCache
          if (existing) {
            applyAuthGetters(session, appTokenCache)
            return existing
          }

          const token = await api.getAppToken()
          set({ appTokenCache: token })
          applyAuthGetters(get().session, token)
          return token
        },

        async requestSms(mobile: string) {
          await get().ensureAppToken()
          await api.registerCustomer({
            mobile: mobile.trim(),
            name: '',
            email: '',
          })
        },

        async loginWithSmsCode(code: string, mobile?: string) {
          const appToken = await get().ensureAppToken()
          const { jwt, user: apiUser } = await api.sendLoginCode(code.trim())
          const user = buildUser(jwt, String(apiUser.id), {
            id: String(apiUser.id),
            name: apiUser.name,
            mobile: apiUser.mobile ?? mobile,
            email: apiUser.email,
          })
          const session: AuthSession = { appToken, jwt, user }
          await saveHouseSession(session)
          set({ session, usingHouseSession: true, ready: true })
          applyAuthGetters(session, get().appTokenCache)
        },

        async connectWithJwt(jwt: string, userId?: string) {
          const trimmed = jwt.trim()
          if (!trimmed) throw new Error('חסר JWT')
          const appToken = await get().ensureAppToken()
          const user = buildUser(trimmed, userId)
          const session: AuthSession = { appToken, jwt: trimmed, user }
          await saveHouseSession(session)
          set({ session, usingHouseSession: true, ready: true })
          applyAuthGetters(session, get().appTokenCache)
        },

        async bootstrapHouseSession() {
          try {
            const shared = await fetchHouseSession()
            if (shared?.jwt) {
              set({
                session: shared,
                appTokenCache: shared.appToken,
                usingHouseSession: true,
                ready: true,
              })
              applyAuthGetters(shared, shared.appToken)
              return true
            }
          } catch {
            // fall through
          }

          const existing = get().session
          if (existing?.jwt) {
            applyAuthGetters(existing, get().appTokenCache)
            set({ ready: true, usingHouseSession: false })
            return true
          }

          if (hasHouseCredentials()) {
            try {
              const appToken = await get().ensureAppToken()
              const user = buildUser(apiConfig.houseJwt, apiConfig.houseUserId)
              const session: AuthSession = {
                appToken,
                jwt: apiConfig.houseJwt,
                user,
              }
              await saveHouseSession(session)
              set({ session, ready: true, usingHouseSession: true })
              applyAuthGetters(session, get().appTokenCache)
              return true
            } catch {
              // fall through
            }
          }

          set({ ready: true })
          return false
        },

        async disconnectHouse() {
          await clearHouseSession()
          set({ session: null, appTokenCache: null, usingHouseSession: false, ready: true })
          applyAuthGetters(null, null)
        },

        logout() {
          void get().disconnectHouse()
        },
      }
    },
    {
      name: 'smartgrade-auth',
      partialize: (state) => ({ session: state.session }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyAuthGetters(state.session, state.appTokenCache)
        }
      },
    },
  ),
)

useAuthStore.subscribe((state) => {
  applyAuthGetters(state.session, state.appTokenCache)
})

/** Vite-backed SmartGrade API and MQTT settings (see `.env` / `.env.example`). */

const trim = (value: string | undefined): string => (value ?? '').trim()

export const apiConfig = {
  apiBaseUrl: trim(import.meta.env.VITE_API_BASE_URL) || 'https://api.iotechv.com/',
  /** Upstream MQTT WebSocket broker (proxied at `/mqtt-ws` for HTTPS/ngrok). */
  mqttUrl: trim(import.meta.env.VITE_MQTT_URL),
  appBasicUser: trim(import.meta.env.VITE_APP_BASIC_USER) || 'dealor_app',
  appBasicPass: trim(import.meta.env.VITE_APP_BASIC_PASS) || 'J2AQHSrNXMkuv70UDh2F',
  /**
   * House mode: skip SMS. Put your account JWT (and user id) in `.env.local` once.
   * The cloud still authenticates; the UI does not.
   */
  skipSmsAuth: trim(import.meta.env.VITE_SKIP_SMS_AUTH).toLowerCase() !== 'false',
  houseJwt: trim(import.meta.env.VITE_USER_JWT),
  houseUserId: trim(import.meta.env.VITE_USER_ID),
  houseUserUuid: trim(import.meta.env.VITE_USER_UUID),
  houseUserName: trim(import.meta.env.VITE_USER_NAME) || 'בית',
} as const

export function basicAuthHeader(user: string, pass: string): string {
  const encoded = btoa(`${user}:${pass}`)
  return `Basic ${encoded}`
}

export function hasHouseCredentials(): boolean {
  return Boolean(apiConfig.houseJwt && (apiConfig.houseUserId || apiConfig.houseUserUuid))
}
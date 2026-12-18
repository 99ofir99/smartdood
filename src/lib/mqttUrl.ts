import { apiConfig } from '../api/config.ts'

/**
 * Browser MQTT must use a same-origin WebSocket when the page is HTTPS
 * (ngrok / HTTPS hosts). Browsers block bare `ws://` from secure pages.
 * Vite dev proxies `/mqtt-ws` → the broker in `VITE_MQTT_URL`.
 * Production has no public WSS on the broker — skip live MQTT (REST still works).
 */
export function resolveMqttUrl(): string | null {
  if (!apiConfig.mqttUrl) return null

  if (typeof window === 'undefined') {
    return apiConfig.mqttUrl
  }

  // Production static/Node host: no MQTT WS proxy — avoid mixed-content / failed sockets.
  if (import.meta.env.PROD) {
    return null
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/mqtt-ws`
}

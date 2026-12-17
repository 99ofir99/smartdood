import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { houseSessionPlugin } from './vite.house-session-plugin.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const mqttBroker =
    (env.VITE_MQTT_URL || 'ws://vernemq.iotechv.com:9001').trim() ||
    'ws://vernemq.iotechv.com:9001'

  // http-proxy wants an http(s) target; ws upgrades are enabled via `ws: true`.
  const mqttProxyTarget = mqttBroker.replace(/^ws/i, 'http')

  return {
    plugins: [react(), houseSessionPlugin()],
    server: {
      host: true,
      allowedHosts: ['.ngrok-free.dev'],
      proxy: {
        // Same-origin WS for HTTPS tunnels (ngrok). Browser → /mqtt-ws → broker.
        '/mqtt-ws': {
          target: mqttProxyTarget,
          changeOrigin: true,
          ws: true,
          rewrite: (path) => path.replace(/^\/mqtt-ws/, '') || '/',
        },
      },
    },
  }
})

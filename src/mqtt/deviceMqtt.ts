import mqtt, { type MqttClient } from 'mqtt'
import { resolveMqttUrl } from '../lib/mqttUrl.ts'
import type { MqttOnlinePayload, MqttPowerPayload } from '../types/api.ts'

export type DeviceMqttCallbacks = {
  onPower?: (deviceId: string, payload: MqttPowerPayload) => void
  onOnline?: (deviceId: string, online: boolean) => void
}

/**
 * Live device status over MQTT. The official app uses `tcp://vernemq.iotechv.com:1883`;
 * browsers use `VITE_MQTT_URL` via the Vite `/mqtt-ws` proxy so HTTPS pages (ngrok)
 * never open insecure `ws://` sockets.
 */
export class DeviceMqttClient {
  private client: MqttClient | null = null

  private powerHandler: DeviceMqttCallbacks['onPower']

  private onlineHandler: DeviceMqttCallbacks['onOnline']

  private subscribedTopics = new Set<string>()

  connect(userId: string, jwt: string): void {
    const url = resolveMqttUrl()
    if (!url) {
      console.warn(
        '[DeviceMqtt] VITE_MQTT_URL is empty — skipping MQTT (browser cannot use raw TCP mqtt://).',
      )
      return
    }

    this.disconnect()

    try {
      this.client = mqtt.connect(url, {
        username: userId,
        password: jwt,
        reconnectPeriod: 5_000,
      })
    } catch (err) {
      console.warn('[DeviceMqtt] connect blocked — live status disabled', err)
      this.client = null
      return
    }

    this.client.on('error', (err) => {
      console.warn('[DeviceMqtt] error', err.message)
    })

    this.client.on('message', (topic, buffer) => {
      this.handleMessage(topic, buffer)
    })
  }

  subscribeSite(siteId: string, deviceId?: string): void {
    if (!this.client) {
      return
    }

    const topics: string[] = [`s/${siteId}/online`]
    if (deviceId) {
      topics.push(`s/${siteId}/${deviceId}/power`)
    }

    for (const topic of topics) {
      if (this.subscribedTopics.has(topic)) {
        continue
      }
      this.client.subscribe(topic, (err) => {
        if (err) {
          console.error('[DeviceMqtt] subscribe failed', topic, err)
        }
      })
      this.subscribedTopics.add(topic)
    }
  }

  onPower(callback: DeviceMqttCallbacks['onPower']): void {
    this.powerHandler = callback
  }

  onOnline(callback: DeviceMqttCallbacks['onOnline']): void {
    this.onlineHandler = callback
  }

  disconnect(): void {
    if (this.client) {
      this.client.end(true)
      this.client = null
    }
    this.subscribedTopics.clear()
  }

  private handleMessage(topic: string, buffer: Uint8Array | string): void {
    const text = typeof buffer === 'string' ? buffer : new TextDecoder().decode(buffer)
    let parsed: unknown
    try {
      parsed = JSON.parse(text) as unknown
    } catch {
      return
    }

    const parts = topic.split('/')
    const siteId = parts[1]
    const maybeDevice = parts[2]
    const kind = parts[3]

    if (!siteId) {
      return
    }

    if (maybeDevice === 'online' || topic.endsWith('/online')) {
      const payload = parsed as MqttOnlinePayload
      const devKey = payload.devKey ?? ''
      const online = payload.online ?? false
      if (devKey && this.onlineHandler) {
        this.onlineHandler(devKey, online)
      }
      return
    }

    if (kind === 'power' && maybeDevice && this.powerHandler) {
      this.powerHandler(maybeDevice, parsed as MqttPowerPayload)
    }
  }
}
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  MAX_EVENTS,
  MAX_SAMPLES_PER_DEVICE,
  SAMPLE_MIN_INTERVAL_MS,
} from '../lib/energy/defaults.ts'
import type {
  EnergySample,
  PowerEvent,
  PowerEventSource,
} from '../types/usage.ts'

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

type RecordPowerInput = {
  deviceId: string
  deviceName?: string
  siteId?: string
  powerOn: boolean
  source: PowerEventSource
  at?: number
  voltage?: number
  current?: number
  powerW?: number
}

type RecordSampleInput = {
  deviceId: string
  powerOn: boolean
  at?: number
  voltage?: number
  current?: number
  powerW?: number
}

type UsageState = {
  events: PowerEvent[]
  samples: EnergySample[]
  lastSampleAt: Record<string, number>
  /** Latest live electrical reading per device (from MQTT when available). */
  liveElectrical: Record<
    string,
    { voltage?: number; current?: number; powerW?: number; at: number }
  >
  recordPowerChange: (input: RecordPowerInput) => void
  recordSample: (input: RecordSampleInput) => void
  clearDevice: (deviceId: string) => void
  clearAll: () => void
}

function trimEvents(events: PowerEvent[]): PowerEvent[] {
  if (events.length <= MAX_EVENTS) return events
  return events.slice(events.length - MAX_EVENTS)
}

function trimSamples(samples: EnergySample[], deviceId: string): EnergySample[] {
  const forDevice = samples.filter((s) => s.deviceId === deviceId)
  if (forDevice.length <= MAX_SAMPLES_PER_DEVICE) return samples
  const drop = forDevice.length - MAX_SAMPLES_PER_DEVICE
  const dropIds = new Set(forDevice.slice(0, drop).map((s) => s.id))
  return samples.filter((s) => !dropIds.has(s.id))
}

export const useUsageStore = create<UsageState>()(
  persist(
    (set, get) => ({
      events: [],
      samples: [],
      lastSampleAt: {},
      liveElectrical: {},

      recordPowerChange(input) {
        const at = input.at ?? Date.now()
        const prev = get().events
        const last = [...prev].reverse().find((e) => e.deviceId === input.deviceId)
        // Skip duplicate consecutive same state
        if (last && last.powerOn === input.powerOn && at - last.at < 1500) {
          return
        }

        const event: PowerEvent = {
          id: newId(),
          deviceId: input.deviceId,
          deviceName: input.deviceName,
          siteId: input.siteId,
          at,
          powerOn: input.powerOn,
          source: input.source,
          voltage: input.voltage,
          current: input.current,
          powerW: input.powerW,
        }

        set((state) => ({
          events: trimEvents([...state.events, event]),
        }))

        // Seed a sample at toggle boundaries for better integration
        get().recordSample({
          deviceId: input.deviceId,
          powerOn: input.powerOn,
          at,
          voltage: input.voltage,
          current: input.current,
          powerW: input.powerW,
        })
      },

      recordSample(input) {
        const at = input.at ?? Date.now()
        const lastAt = get().lastSampleAt[input.deviceId] ?? 0
        if (at - lastAt < SAMPLE_MIN_INTERVAL_MS && input.powerW == null) {
          // Still refresh live electrical below
        } else if (at - lastAt < SAMPLE_MIN_INTERVAL_MS) {
          set((state) => ({
            liveElectrical: {
              ...state.liveElectrical,
              [input.deviceId]: {
                voltage: input.voltage,
                current: input.current,
                powerW: input.powerW,
                at,
              },
            },
          }))
          return
        }

        const sample: EnergySample = {
          id: newId(),
          deviceId: input.deviceId,
          at,
          powerOn: input.powerOn,
          voltage: input.voltage,
          current: input.current,
          powerW: input.powerW,
        }

        set((state) => {
          const samples = trimSamples(
            [...state.samples, sample],
            input.deviceId,
          )
          return {
            samples,
            lastSampleAt: { ...state.lastSampleAt, [input.deviceId]: at },
            liveElectrical: {
              ...state.liveElectrical,
              [input.deviceId]: {
                voltage: input.voltage,
                current: input.current,
                powerW: input.powerW,
                at,
              },
            },
          }
        })
      },

      clearDevice(deviceId) {
        set((state) => {
          const { [deviceId]: _a, ...lastSampleAt } = state.lastSampleAt
          const { [deviceId]: _b, ...liveElectrical } = state.liveElectrical
          return {
            events: state.events.filter((e) => e.deviceId !== deviceId),
            samples: state.samples.filter((s) => s.deviceId !== deviceId),
            lastSampleAt,
            liveElectrical,
          }
        })
      },

      clearAll() {
        set({
          events: [],
          samples: [],
          lastSampleAt: {},
          liveElectrical: {},
        })
      },
    }),
    {
      name: 'smartdood-usage',
      partialize: (state) => ({
        events: state.events,
        samples: state.samples,
        lastSampleAt: state.lastSampleAt,
      }),
    },
  ),
)

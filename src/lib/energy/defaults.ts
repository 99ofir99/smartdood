/** Typical Israeli domestic electric water heater at mains voltage. */
export const DEFAULT_MAINS_VOLTAGE = 230

/** Conservative rated power when MQTT has no watts/amps (common 2 kW element). */
export const DEFAULT_BOILER_WATTS = 2000

/** Soft cap for stored MQTT samples per device (rolling window). */
export const MAX_SAMPLES_PER_DEVICE = 4000

/** Soft cap for power events kept in local history. */
export const MAX_EVENTS = 2000

/** Ignore MQTT sample spam closer than this (ms). */
export const SAMPLE_MIN_INTERVAL_MS = 2000

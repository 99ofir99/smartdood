import type { Timer } from '../types/api.ts'
import { normalizeDayCodes, type WeekDayId } from './timerDays.ts'

const WEEK_IDS: WeekDayId[] = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
]

/**
 * True when this timer's ON window covers `now`.
 * Off-only timers never count as "running".
 */
export function isTimerActiveNow(timer: Timer, now = new Date()): boolean {
  if (timer.is_enabled === false) return false

  const detail = timer.timer_detail
  if (!detail?.on_time) return false

  const onMs = parseTimerInstant(detail.on_time, now)
  const offMs = detail.off_time
    ? parseTimerInstant(detail.off_time, now)
    : null

  // Absolute one-shot window (cloud stores unix for normal timers)
  if (onMs?.absolute) {
    if (now.getTime() < onMs.ms) return false
    if (offMs?.absolute) return now.getTime() < offMs.ms
    // ON-only absolute: active from fire time for the rest of that calendar day
    const end = new Date(onMs.ms)
    end.setHours(23, 59, 59, 999)
    return now.getTime() <= end.getTime()
  }

  if (!onMs) return false

  const today = todayWeekDayIdFor(now)
  const yesterday = WEEK_IDS[(now.getDay() + 6) % 7]!
  const days = normalizeDayCodes(detail.days)
  const isOnce = Boolean(
    detail.days?.some(
      (d) => typeof d === 'string' && d.toLowerCase() === 'once',
    ),
  )
  const appliesToday =
    isOnce || days.length === 0 ? true : days.includes(today)
  const appliesYesterday =
    isOnce || days.length === 0 ? false : days.includes(yesterday)

  const nowMins = now.getHours() * 60 + now.getMinutes()
  const onMins = onMs.minutesOfDay

  if (offMs && !offMs.absolute) {
    const offMins = offMs.minutesOfDay
    if (onMins === offMins) return false

    // Same-day window: on < off
    if (onMins < offMins) {
      return appliesToday && nowMins >= onMins && nowMins < offMins
    }

    // Overnight: on → midnight on start day, midnight → off on next day
    if (nowMins >= onMins) return appliesToday
    if (nowMins < offMins) return appliesYesterday
    return false
  }

  // ON-only clock time: active from on_time until end of day
  return appliesToday && nowMins >= onMins
}

function todayWeekDayIdFor(now: Date): WeekDayId {
  return WEEK_IDS[now.getDay()]!
}

type ParsedClock = {
  minutesOfDay: number
  ms: number
  absolute: boolean
}

/** Parse HH:mm or unix seconds/ms into clock minutes and/or absolute ms. */
function parseTimerInstant(
  value: string,
  now: Date,
): ParsedClock | null {
  if (/^\d{1,2}:\d{2}$/.test(value)) {
    const [hRaw, mRaw] = value.split(':')
    const h = Number(hRaw)
    const m = Number(mRaw)
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null
    const minutesOfDay = h * 60 + m
    const local = new Date(now)
    local.setHours(h, m, 0, 0)
    return { minutesOfDay, ms: local.getTime(), absolute: false }
  }

  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return null

  let ms = n
  if (n < 1e12) ms = n * 1000
  if (ms > 1e14) ms = Math.floor(n / 1000)
  if (ms > 1e14) return null

  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return null

  return {
    minutesOfDay: d.getHours() * 60 + d.getMinutes(),
    ms,
    absolute: true,
  }
}

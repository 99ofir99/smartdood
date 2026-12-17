import { isGenericTimerName } from '../lib/buildTimerRequest.ts'
import {
  formatDayCodes,
  normalizeDayCodes,
  type WeekDayId,
} from '../lib/timerDays.ts'
import type { Timer, TimerKind } from '../types/api.ts'

export type TimerViewModel = {
  timeLabel: string
  operationLabel: string
  daysLabel: string
  kindLabel: string
  activeDays: WeekDayId[]
  isOnce: boolean
  customName: string | null
  enabled: boolean
}

export function describeTimer(timer: Timer): TimerViewModel {
  const detail = timer.timer_detail
  const enabled = timer.is_enabled !== false

  const onLabel = formatClock(detail?.on_time)
  const offLabel = formatClock(detail?.off_time)

  let timeLabel = ''
  let operationLabel = ''

  if (onLabel && offLabel) {
    timeLabel = `${onLabel} – ${offLabel}`
    operationLabel = 'הדלקה וכיבוי'
  } else if (onLabel) {
    timeLabel = onLabel
    operationLabel = 'הדלקה'
  } else if (offLabel) {
    timeLabel = offLabel
    operationLabel = 'כיבוי'
  } else if (detail?.start_period && detail?.stop_period) {
    timeLabel = `${detail.start_period} – ${detail.stop_period}`
    operationLabel = 'דפוס'
  } else {
    timeLabel = `תזמון #${timer.id}`
    operationLabel = 'תזמון'
  }

  const isOnce =
    timer.timer_kind === 'normal' ||
    Boolean(
      detail?.days?.some(
        (d) => typeof d === 'string' && d.toLowerCase() === 'once',
      ),
    )

  const activeDays = normalizeDayCodes(detail?.days)
  const daysLabel = isOnce ? 'חד־פעמי' : formatDayCodes(detail?.days)
  const kindLabel = isOnce ? 'חד־פעמי' : kindLabelHe(timer.timer_kind)
  const customName =
    timer.name && !isGenericTimerName(timer.name) ? timer.name.trim() : null

  return {
    timeLabel,
    operationLabel,
    daysLabel,
    kindLabel,
    activeDays,
    isOnce,
    customName,
    enabled,
  }
}

/** @deprecated prefer describeTimer */
export function formatTimerSummary(timer: Timer): string {
  const v = describeTimer(timer)
  return [v.timeLabel, v.daysLabel, v.kindLabel].filter(Boolean).join(' · ')
}

function kindLabelHe(kind: TimerKind | undefined): string {
  switch (kind) {
    case 'recurring':
      return 'מחזורי'
    case 'normal':
      return 'חד־פעמי'
    case 'pattern':
      return 'דפוס'
    case 'off_on':
      return 'כיבוי והדלקה'
    default:
      return ''
  }
}

/** Accept HH:mm or unix seconds/ms strings from the cloud. */
function formatClock(value: string | undefined): string | null {
  if (!value) return null
  if (/^\d{1,2}:\d{2}$/.test(value)) return value

  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return value

  // Guard absurd double-ms values from some one-time responses
  let ms = n
  if (n < 1e12) ms = n * 1000
  if (ms > 1e14) ms = Math.floor(n / 1000)
  if (ms > 1e14) return null

  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })
}

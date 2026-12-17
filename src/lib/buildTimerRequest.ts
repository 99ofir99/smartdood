import type { TimerDetail, TimerKind, TimerRequest } from '../types/api.ts'
import { sortDayCodes, type WeekDayId } from './timerDays.ts'

export type TimerPeriod = 'once' | 'recurring'
export type TimerOperation = 'on' | 'off' | 'on_off'

export type CreateTimerInput = {
  period: TimerPeriod
  operation: TimerOperation
  onTime: string
  offTime: string
  days: WeekDayId[]
  enabled?: boolean
}

const GENERIC_NAMES = new Set([
  'recurring',
  'onetime',
  'one-time',
  'scheduled',
  'cyclic',
  'pattern',
])

export function isGenericTimerName(name: string | undefined): boolean {
  if (!name?.trim()) return true
  return GENERIC_NAMES.has(name.trim().toLowerCase())
}

export function buildCreateTimerPayloads(
  input: CreateTimerInput,
): TimerRequest['timer'][] {
  const enabled = input.enabled ?? true
  const switches = {
    switch_1: true,
    switch_2: false,
    switch_3: false,
  }

  if (input.period === 'recurring') {
    if (input.days.length === 0) {
      throw new Error('נא לבחור לפחות יום אחד')
    }

    if (
      input.operation === 'on_off' &&
      input.onTime &&
      input.offTime &&
      input.onTime >= input.offTime
    ) {
      throw new Error('שעת הכיבוי חייבת להיות אחרי ההדלקה')
    }

    const detail: TimerDetail = {
      days: sortDayCodes(input.days),
      ...switches,
    }

    if (input.operation === 'on' || input.operation === 'on_off') {
      detail.on_time = requireTime(input.onTime, 'הדלקה')
    }
    if (input.operation === 'off' || input.operation === 'on_off') {
      detail.off_time = requireTime(input.offTime, 'כיבוי')
    }

    return [
      {
        name: 'Recurring',
        is_enabled: enabled,
        timer_kind: 'recurring' satisfies TimerKind,
        timer_detail: detail,
      },
    ]
  }

  // One-time — cloud rewrites HH:mm to absolute timestamps. Sending on+off
  // together drops on_time, so split into two creates when both are needed.
  if (input.operation === 'on_off') {
    return [
      {
        name: 'OneTime',
        is_enabled: enabled,
        timer_kind: 'normal',
        timer_detail: {
          on_time: requireTime(input.onTime, 'הדלקה'),
          days: ['once'],
          ...switches,
        },
      },
      {
        name: 'OneTime',
        is_enabled: enabled,
        timer_kind: 'normal',
        timer_detail: {
          off_time: requireTime(input.offTime, 'כיבוי'),
          days: ['once'],
          ...switches,
        },
      },
    ]
  }

  if (input.operation === 'on') {
    return [
      {
        name: 'OneTime',
        is_enabled: enabled,
        timer_kind: 'normal',
        timer_detail: {
          on_time: requireTime(input.onTime, 'הדלקה'),
          days: ['once'],
          ...switches,
        },
      },
    ]
  }

  return [
    {
      name: 'OneTime',
      is_enabled: enabled,
      timer_kind: 'normal',
      timer_detail: {
        off_time: requireTime(input.offTime, 'כיבוי'),
        days: ['once'],
        ...switches,
      },
    },
  ]
}

function requireTime(value: string, label: string): string {
  if (!value?.trim()) {
    throw new Error(`נא לבחור שעת ${label}`)
  }
  return value
}

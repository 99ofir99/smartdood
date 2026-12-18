import type {
  CreateTimerInput,
  TimerOperation,
  TimerPeriod,
} from '../lib/buildTimerRequest.ts'
import type { WeekDayId } from '../lib/timerDays.ts'
import type { Timer } from './api.ts'

export type ScheduleRowProps = {
  timer: Timer
  busy: boolean
  isRunning: boolean
  onToggleEnabled: (enabled: boolean) => void
  onDelete: () => void
}

export type ScheduleListProps = {
  timers: Timer[]
  runningTimerIds: Set<number>
  loading: boolean
  error: string | null
  busyTimerId: number | null
  creating: boolean
  formOpen: boolean
  onRefresh: () => void
  onToggleForm: () => void
  onToggleEnabled: (timerId: number, enabled: boolean) => void
  onDelete: (timerId: number) => void
  onCreate: (input: CreateTimerInput) => Promise<void>
}

export type ScheduleCreateFormProps = {
  busy: boolean
  error: string | null
  onSubmit: (input: CreateTimerInput) => Promise<void>
  onCancel: () => void
}

export type DayPickerProps = {
  selected: WeekDayId[]
  disabled?: boolean
  onChange: (days: WeekDayId[]) => void
}

export type DayDotsProps = {
  activeDays: WeekDayId[]
  enabled: boolean
  once: boolean
}

export type ScheduleCreateFormState = {
  period: TimerPeriod
  operation: TimerOperation
  onTime: string
  offTime: string
  days: WeekDayId[]
  error: string | null
}

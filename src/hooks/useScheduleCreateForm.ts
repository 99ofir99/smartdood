import { useCallback, useState, type FormEvent } from 'react'
import type {
  CreateTimerInput,
  TimerOperation,
  TimerPeriod,
} from '../lib/buildTimerRequest.ts'
import { ALL_WEEK_DAYS } from '../lib/timerDays.ts'
import type { ScheduleCreateFormState } from '../types/schedules-ui.ts'

const INITIAL: ScheduleCreateFormState = {
  period: 'recurring',
  operation: 'on_off',
  onTime: '07:00',
  offTime: '07:15',
  days: [...ALL_WEEK_DAYS],
  error: null,
}

type Options = {
  busy: boolean
  onSubmit: (input: CreateTimerInput) => Promise<void>
}

export function useScheduleCreateForm({ busy, onSubmit }: Options) {
  const [state, setState] = useState<ScheduleCreateFormState>(INITIAL)

  const setPeriod = useCallback((period: TimerPeriod) => {
    setState((s) => ({ ...s, period, error: null }))
  }, [])

  const setOperation = useCallback((operation: TimerOperation) => {
    setState((s) => ({ ...s, operation, error: null }))
  }, [])

  const setOnTime = useCallback((onTime: string) => {
    setState((s) => ({ ...s, onTime, error: null }))
  }, [])

  const setOffTime = useCallback((offTime: string) => {
    setState((s) => ({ ...s, offTime, error: null }))
  }, [])

  const setDays = useCallback((days: ScheduleCreateFormState['days']) => {
    setState((s) => ({ ...s, days, error: null }))
  }, [])

  const handleSubmit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault()
      if (busy) return

      try {
        await onSubmit({
          period: state.period,
          operation: state.operation,
          onTime: state.onTime,
          offTime: state.offTime,
          days: state.days,
        })
        setState(INITIAL)
      } catch (err) {
        setState((s) => ({
          ...s,
          error: err instanceof Error ? err.message : 'יצירת התזמון נכשלה',
        }))
      }
    },
    [busy, onSubmit, state],
  )

  const needsOn =
    state.operation === 'on' || state.operation === 'on_off'
  const needsOff =
    state.operation === 'off' || state.operation === 'on_off'

  return {
    ...state,
    needsOn,
    needsOff,
    setPeriod,
    setOperation,
    setOnTime,
    setOffTime,
    setDays,
    handleSubmit,
  }
}

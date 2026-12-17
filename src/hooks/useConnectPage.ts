import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore.ts'
import type { LoginStep } from '../types/auth-ui.ts'

export function useConnectPage() {
  const ready = useAuthStore((s) => s.ready)
  const requestSms = useAuthStore((s) => s.requestSms)
  const loginWithSmsCode = useAuthStore((s) => s.loginWithSmsCode)
  const navigate = useNavigate()

  const [step, setStep] = useState<LoginStep>('booting')
  const [mobile, setMobile] = useState('972')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (ready && step === 'booting') {
      setStep('mobile')
    }
  }, [ready, step])

  const onRequestSms = useCallback(async () => {
    setBusy(true)
    setErrorMessage(null)
    try {
      await requestSms(mobile)
      setStep('code')
    } catch (err) {
      setStep('error')
      setErrorMessage(err instanceof Error ? err.message : 'שליחת SMS נכשלה')
    } finally {
      setBusy(false)
    }
  }, [mobile, requestSms])

  const onSubmitCode = useCallback(async () => {
    setBusy(true)
    setErrorMessage(null)
    try {
      await loginWithSmsCode(code, mobile)
      navigate('/', { replace: true })
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'קוד שגוי')
    } finally {
      setBusy(false)
    }
  }, [code, mobile, loginWithSmsCode, navigate])

  return {
    step,
    mobile,
    code,
    busy,
    errorMessage,
    onMobileChange: setMobile,
    onCodeChange: setCode,
    onRequestSms,
    onSubmitCode,
  }
}

export type LoginStep = 'booting' | 'mobile' | 'code' | 'error'

export type LoginFormViewProps = {
  step: LoginStep
  mobile: string
  code: string
  busy: boolean
  errorMessage: string | null
  onMobileChange: (value: string) => void
  onCodeChange: (value: string) => void
  onRequestSms: () => void
  onSubmitCode: () => void
}

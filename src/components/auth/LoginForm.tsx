import type { LoginFormViewProps } from '../../types/auth-ui.ts'
import styles from './LoginForm.module.css'

export function LoginForm({
  step,
  mobile,
  code,
  busy,
  errorMessage,
  onMobileChange,
  onCodeChange,
  onRequestSms,
  onSubmitCode,
}: LoginFormViewProps) {
  if (step === 'booting') {
    return (
      <div className={styles.card}>
        <p className={styles.brand}>SmartDood</p>
        <h1 className={styles.heading}>דוד חכם</h1>
        <p className={styles.sub}>בודק אם הבית כבר מחובר…</p>
        <div className={styles.preparing} aria-busy="true">
          <div className="spinner" role="status" aria-label="טוען" />
        </div>
      </div>
    )
  }

  return (
    <div className={styles.card}>
      <p className={styles.brand}>SmartDood</p>
      <h1 className={styles.heading}>
        {step === 'code' ? 'קוד מה־SMS' : 'חיבור חד־פעמי לבית'}
      </h1>
      <p className={styles.sub}>
        {step === 'code'
          ? 'הזן את הקוד שנשלח לנייד. אחרי זה כל המכשירים בבית ייכנסו אוטומטית.'
          : 'התחברות רגילה ב־SMS — פעם אחת בלבד. החיבור נשמר לשרת הבית לכולם.'}
      </p>

      {errorMessage ? (
        <div className={styles.error} role="alert">
          {errorMessage}
        </div>
      ) : null}

      {step === 'mobile' || step === 'error' ? (
        <>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-mobile">
              מספר נייד
            </label>
            <input
              id="login-mobile"
              className={styles.input}
              value={mobile}
              onChange={(e) => onMobileChange(e.target.value)}
              placeholder="9725xxxxxxxx"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
            />
          </div>
          <button
            type="button"
            className={styles.primary}
            disabled={busy || mobile.trim().length < 9}
            onClick={onRequestSms}
          >
            {busy ? 'שולח…' : 'שלח קוד SMS'}
          </button>
        </>
      ) : null}

      {step === 'code' ? (
        <>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-code">
              קוד אימות
            </label>
            <input
              id="login-code"
              className={`${styles.input} ${styles.codeInput}`}
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              placeholder="••••"
              inputMode="numeric"
              autoComplete="one-time-code"
              dir="ltr"
            />
          </div>
          <button
            type="button"
            className={styles.primary}
            disabled={busy || code.trim().length < 4}
            onClick={onSubmitCode}
          >
            {busy ? 'מתחבר…' : 'התחבר ושמור לבית'}
          </button>
        </>
      ) : null}
    </div>
  )
}

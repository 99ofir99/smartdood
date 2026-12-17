import { LoginForm } from '../components/auth/LoginForm.tsx'
import { useConnectPage } from '../hooks/useConnectPage.ts'
import styles from './LoginPage.module.css'

export function LoginPage() {
  const props = useConnectPage()

  return (
    <div className={styles.page}>
      <LoginForm {...props} />
    </div>
  )
}

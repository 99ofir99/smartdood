import { useEffect, useRef } from 'react'
import { useAuthStore } from '../store/authStore.ts'
import { useDeviceStore } from '../store/deviceStore.ts'

export function useSessionBootstrap() {
  const session = useAuthStore((s) => s.session)
  const bootstrapHouseSession = useAuthStore((s) => s.bootstrapHouseSession)
  const loadSites = useDeviceStore((s) => s.loadSites)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const run = () => {
      void bootstrapHouseSession()
    }

    const persistApi = useAuthStore.persist
    if (persistApi.hasHydrated()) {
      run()
      return
    }

    const unsub = persistApi.onFinishHydration(() => {
      run()
    })
    return unsub
  }, [bootstrapHouseSession])

  useEffect(() => {
    if (!session) return
    void loadSites()
  }, [session, loadSites])
}

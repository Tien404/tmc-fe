import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from './layouts/MainLayout'
import { EmployeeLoginPage } from './pages/EmployeeLoginPage'
import { EmployeeQrPage } from './pages/EmployeeQrPage'
import { KioskPage } from './pages/KioskPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { api, ApiError, message } from './services/api'
import { toast } from 'react-toastify'
import type { Employee } from './types/employee'

export default function App() {
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [checkingSession, setCheckingSession] = useState(
    () => window.location.pathname !== '/kiosk',
  )

  const clearSession = useCallback(() => setEmployee(null), [])

  useEffect(() => {
    if (window.location.pathname === '/kiosk') return
    let cancelled = false
    void api<Employee>('/identity/api/auth/session')
      .then(
        (employee) => {
          if (!cancelled) setEmployee(employee)
        },
        (error: unknown) => {
          if (
            !cancelled &&
            !(error instanceof ApiError && error.status === 401)
          ) {
            toast.error(message(error))
          }
        },
      )
      .finally(() => {
        if (!cancelled) setCheckingSession(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function signIn(selected: Employee) {
    setEmployee(selected)
  }

  async function signOut() {
    try {
      await api('/identity/api/auth/logout', {})
      clearSession()
    } catch (error) {
      toast.error(message(error))
    }
  }

  if (checkingSession) {
    return (
      <p role="status" className="p-6">
        Loading…
      </p>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/employee" replace />} />
          <Route path="/employee">
            <Route
              index
              element={
                employee ? (
                  <Navigate to="qr" replace />
                ) : (
                  <EmployeeLoginPage onSignIn={signIn} />
                )
              }
            />
            <Route
              path="qr"
              element={
                employee ? (
                  <EmployeeQrPage
                    employee={employee}
                    onSignOut={() => void signOut()}
                    onSessionExpired={clearSession}
                  />
                ) : (
                  <Navigate to="/employee" replace />
                )
              }
            />
          </Route>
          <Route path="/kiosk" element={<KioskPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

import { Outlet } from 'react-router-dom'
import { ThemeProvider } from '../theme/ThemeContext'
import { AuthProvider } from './AuthContext'

export function RootProviders() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    </ThemeProvider>
  )
}
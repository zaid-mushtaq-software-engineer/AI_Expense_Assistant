import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { login, logout as logoutApi, register } from '../features/auth/auth.api'
import type { LoginRequest, RegisterRequest, UserResponse } from '../types/api'
import {
  clearStoredAuth,
  loadStoredAuth,
  persistAuth,
  registerUnauthorizedHandler,
  setAccessToken,
} from './authToken'

interface AuthContextValue {
  user: UserResponse | null
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (body: LoginRequest) => Promise<void>
  register: (body: RegisterRequest) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [user, setUser] = useState<UserResponse | null>(null)
  const [accessToken, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const applyAuth = useCallback((token: string, nextUser: UserResponse, expiresInSeconds: number) => {
    const expiresAt = Date.now() + expiresInSeconds * 1000
    persistAuth({ accessToken: token, user: nextUser, expiresAt })
    setToken(token)
    setUser(nextUser)
  }, [])

  const clearAuth = useCallback(() => {
    clearStoredAuth()
    setToken(null)
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    const stored = loadStoredAuth()
    if (stored) {
      setAccessToken(stored.accessToken)
      setToken(stored.accessToken)
      setUser(stored.user)
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearAuth()
      navigate('/login', { replace: true })
    })
    return () => registerUnauthorizedHandler(() => {})
  }, [clearAuth, navigate])

  const doLogin = useCallback(
    async (body: LoginRequest) => {
      const res = await login(body)
      applyAuth(res.accessToken, res.user, res.expiresIn)
    },
    [applyAuth],
  )

  const doRegister = useCallback(
    async (body: RegisterRequest) => {
      const res = await register(body)
      applyAuth(res.accessToken, res.user, res.expiresIn)
    },
    [applyAuth],
  )

  const doLogout = useCallback(async () => {
    try {
      if (accessToken) {
        await logoutApi()
      }
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401) {
        throw e
      }
    } finally {
      clearAuth()
      navigate('/login', { replace: true })
    }
  }, [accessToken, clearAuth, navigate])

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(accessToken && user),
      isLoading,
      login: doLogin,
      register: doRegister,
      logout: doLogout,
    }),
    [user, accessToken, isLoading, doLogin, doRegister, doLogout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
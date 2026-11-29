const STORAGE_KEY = 'expense_assistant.auth'

export interface StoredAuth {
  accessToken: string
  /** Unix epoch ms when the JWT should be treated as expired client-side */
  expiresAt?: number
  user: { id: number; name: string; email: string }
}

let accessToken: string | null = null
let onUnauthorized: (() => void) | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function loadStoredAuth(): StoredAuth | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredAuth
    if (!parsed.accessToken || !parsed.user) return null
    if (parsed.expiresAt != null && Date.now() >= parsed.expiresAt) {
      sessionStorage.removeItem(STORAGE_KEY)
      setAccessToken(null)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function persistAuth(data: StoredAuth) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  setAccessToken(data.accessToken)
}

export function clearStoredAuth() {
  sessionStorage.removeItem(STORAGE_KEY)
  setAccessToken(null)
}

export function registerUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

export function notifyUnauthorized() {
  onUnauthorized?.()
}
import { apiPost } from '../../api/client'
import type { AuthResponse, LoginRequest, RegisterRequest } from '../../types/api'

export function register(request: RegisterRequest) {
  return apiPost<AuthResponse>('/auth/register', request)
}

export function login(request: LoginRequest) {
  return apiPost<AuthResponse>('/auth/login', request)
}

export function logout() {
  return apiPost<void>('/auth/logout', undefined)
}
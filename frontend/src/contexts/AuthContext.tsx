import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { authApi, User, ApiError, setSessionExpiredCallback } from '../services/api'

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  sessionExpired: boolean
  login: (username: string, password: string, rememberMe?: boolean) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
  clearSessionExpired: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)

  // Set up session expired callback
  useEffect(() => {
    setSessionExpiredCallback(() => {
      setUser(null)
      setSessionExpired(true)
    })
  }, [])

  /**
   * On mount: try to restore session via GET /api/auth/me
   */
  const checkAuth = useCallback(async () => {
    const token = sessionStorage.getItem('accessToken')
    if (!token) {
      setIsLoading(false)
      return
    }
    try {
      const res = await authApi.getMe()
      setUser(res.data)
    } catch (err) {
      // Token invalid/expired — clear
      sessionStorage.removeItem('accessToken')
      sessionStorage.removeItem('refreshToken')
      if (err instanceof ApiError && err.code === 'SESSION_EXPIRED') {
        setSessionExpired(true)
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  /**
   * Login: POST /api/auth/login
   */
  async function login(username: string, password: string, rememberMe = false) {
    setError(null)
    setSessionExpired(false)
    try {
      const res = await authApi.login({ username, password, rememberMe })
      const { user: userData, tokens } = res.data

      sessionStorage.setItem('accessToken', tokens.accessToken)
      sessionStorage.setItem('refreshToken', tokens.refreshToken)
      setUser(userData)
    } catch (err) {
      console.error('Login error:', err)
      if (err instanceof ApiError) {
        setError(err.message)
      } else if (err instanceof Error) {
        setError(err.message || 'An unexpected error occurred')
      } else {
        setError('An unexpected error occurred')
      }
      throw err
    }
  }

  /**
   * Logout: POST /api/auth/logout then clear local state
   */
  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // Ignore — still clear local state
    } finally {
      setUser(null)
      sessionStorage.removeItem('accessToken')
      sessionStorage.removeItem('refreshToken')
    }
  }

  function clearError() {
    setError(null)
  }

  function clearSessionExpired() {
    setSessionExpired(false)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        error,
        sessionExpired,
        login,
        logout,
        clearError,
        clearSessionExpired,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

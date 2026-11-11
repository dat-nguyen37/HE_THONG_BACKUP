import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { authApi, User, ApiError, setSessionExpiredCallback, getAccessToken, setTokens, clearTokens } from '../services/api'
import { queryClient } from '../shared/providers/QueryClientProvider'

interface AuthContextType {
  user: User | null
  isAdmin: boolean
  companyId: string | null
  companyName: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  sessionExpired: boolean
  login: (username: string, password: string, rememberMe?: boolean) => Promise<any>
  completeTwoFactorLogin: (data: any, rememberMe?: boolean) => void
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
      // Không giữ dữ liệu của phiên cũ cho người đăng nhập tiếp theo
      queryClient.clear()
    })
  }, [])

  /**
   * On mount: try to restore session via GET /api/auth/me
   */
  const checkAuth = useCallback(async () => {
    const token = getAccessToken()
    if (!token) {
      setIsLoading(false)
      return
    }
    try {
      const res = await authApi.getMe()
      setUser(res.data)
    } catch (err) {
      // Token invalid/expired — clear
      clearTokens()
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
   * Returns user data if no 2FA, or { requires2fa: true, tempToken } if 2FA required
   */
  async function login(username: string, password: string, rememberMe = false) {
    setError(null)
    setSessionExpired(false)
    try {
      const res = await authApi.login({ username, password, rememberMe })

      // Check if 2FA is required
      if ((res.data as any).requires2fa) {
        return res.data
      }

      // Normal login - set tokens and user
      const { user: userData, tokens } = res.data
      if (tokens) {
        setTokens(tokens.accessToken, tokens.refreshToken, rememberMe)
      }
      setUser(userData)
      return res.data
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
   * Complete 2FA login - save tokens and set user
   */
  function completeTwoFactorLogin(
    data: { user: User; tokens: { accessToken: string; refreshToken: string } },
    rememberMe = false,
  ) {
    if (data.tokens) {
      setTokens(data.tokens.accessToken, data.tokens.refreshToken, rememberMe)
    }
    if (data.user) {
      setUser(data.user)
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
      clearTokens()
      // Không giữ dữ liệu của phiên cũ cho người đăng nhập tiếp theo
      queryClient.clear()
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
        isAdmin: user?.role === 'admin',
        companyId: user?.companyId ?? null,
        companyName: user?.companyName ?? null,
        isAuthenticated: !!user,
        isLoading,
        error,
        sessionExpired,
        login,
        completeTwoFactorLogin,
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

/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import API, { getStoredToken, setStoredToken } from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  const refreshUser = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return null
    }

    try {
      const response = await API.get('/auth/me')
      setUser(response.data?.user || null)
      return response.data?.user || null
    } catch {
      setStoredToken('')
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) return

    let active = true
    API.get('/auth/me')
      .then((response) => {
        if (active) setUser(response.data?.user || null)
      })
      .catch(() => {
        setStoredToken('')
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [])

  const login = async (credentials) => {
    const response = await API.post('/auth/login', credentials)
    if (response.data?.token) {
      setStoredToken(response.data.token)
    }
    setUser(response.data?.user || null)
    return response.data
  }

  const register = async (payload) => {
    const response = await API.post('/auth/register', payload)
    return response.data
  }

  const logout = async () => {
    try {
      await API.post('/auth/logout')
    } catch {
      // Clear local session even if request fails
    } finally {
      setStoredToken('')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}

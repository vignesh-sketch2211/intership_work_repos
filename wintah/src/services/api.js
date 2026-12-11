import axios from 'axios'

const envApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '')

export const API_BASE_URL =
  envApiUrl ||
  (import.meta.env.DEV
    ? 'http://localhost:3000'
    : 'https://intership-work-repos.onrender.com')

const TOKEN_STORAGE_KEY = 'auth_token'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage access errors
  }
}

const API = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 25000,
})

API.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      setStoredToken('')
      window.dispatchEvent(new CustomEvent('auth:unauthorized'))
    }
    return Promise.reject(error)
  }
)

export default API

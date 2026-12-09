import { io } from 'socket.io-client'
import { API_BASE_URL, getStoredToken } from './services/api.js'

const socket = io(API_BASE_URL || undefined, {
  autoConnect: false,
  withCredentials: true,
  auth: (cb) => {
    cb({ token: getStoredToken() })
  },
})

export default socket

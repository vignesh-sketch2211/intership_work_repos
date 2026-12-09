import { useEffect, useState } from 'react'
import socket from './src/socket.js'

export default function SocketDemo() {
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    socket.connect()
    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.disconnect()
    }
  }, [])

  return (
    <div>
      <h1>SocketDemo</h1>
      <p>Status: {connected ? 'Connected' : 'Disconnected'}</p>
    </div>
  )
}

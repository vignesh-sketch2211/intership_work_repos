import { useEffect, useState } from 'react'
import API from '../src/services/api.js'
import socket from '../src/socket.js'
import { useAuth } from '../src/context/AuthContext.jsx'

export default function Chat() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [receiverId, setReceiverId] = useState('')
  const [content, setContent] = useState('')
  const [messages, setMessages] = useState([])
  const [connected, setConnected] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    API.get('/auth/users')
      .then((res) => {
        if (!active) return
        const list = res.data?.users || []
        setUsers(list)
        if (list.length > 0) {
          setReceiverId((current) => current || list[0]._id)
        }
      })
      .catch(() => {
        // Users can still enter a receiver ID manually
      })

  return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!receiverId || receiverId.length !== 24) {
      return
    }

    let active = true
    API.get(`/messages/${receiverId}`)
      .then((res) => {
        if (!active) return
        setMessages(res.data?.messages || [])
      })
      .catch(() => {
        if (active) setMessages([])
      })

  return () => {
      active = false
    }
  }, [receiverId])

  useEffect(() => {
    socket.connect()

    const handleConnect = () => {
      setConnected(true)
      setError('')
    }

    const handleDisconnect = () => {
      setConnected(false)
    }

    const handleConnectError = (err) => {
      setConnected(false)
      setError(err?.message || 'Unable to connect to real-time chat server.')
    }

    const handleReceiveMessage = (message) => {
      setMessages((prev) => {
        if (message?._id && prev.some((m) => m._id === message._id)) {
          return prev
        }
        return [...prev, message]
      })
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)
    socket.on('receive_msg', handleReceiveMessage)

  return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
      socket.off('receive_msg', handleReceiveMessage)
      socket.disconnect()
    }
  }, [])

  const sendMessage = (event) => {
    event?.preventDefault()
    if (!receiverId.trim() || !content.trim() || sending) return

    if (!connected) {
      setError('Socket is not connected yet.')
      return
    }

    setSending(true)
    setError('')

    socket.emit(
      'chat_message',
      {
        receiverId: receiverId.trim(),
        content: content.trim(),
      },
      (response) => {
        setSending(false)
        if (response?.success && response.message) {
          setMessages((prev) => [...prev, response.message])
          setContent('')
        } else {
          setError(response?.message || 'Message sending failed.')
        }
      }
    )
  }

  const visibleMessages = receiverId && receiverId.length === 24 ? messages : []

  return (
    <section className="chat-page">
      <div className="chat-header">
        <div>
          <p className="eyebrow">
            <span /> Real-time messaging
          </p>
          <h1>One-to-One Chat</h1>
        </div>
        <span className={`chat-status-pill ${connected ? 'online' : 'offline'}`}>
          {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>

      {user && (
        <p className="chat-self-id">
          Signed in as <strong>{user.name}</strong> (Your ID: <code>{user._id}</code>)
        </p>
      )}

      <div className="chat-controls">
        {users.length > 0 && (
          <label>
            Select recipient
            <select value={receiverId} onChange={(e) => setReceiverId(e.target.value)}>
              <option value="">Choose a user...</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </label>
        )}

        <label>
          Receiver User ID
          <input
            type="text"
            placeholder="Paste receiver user ID (24-char ObjectId)"
            value={receiverId}
            onChange={(e) => setReceiverId(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="chat-messages" aria-live="polite">
        {visibleMessages.length === 0 ? (
          <p className="task-empty">No messages in this conversation yet.</p>
        ) : (
          visibleMessages.map((message, index) => {
            const isMine = user && message.sender === user._id
            return (
              <div
                key={message._id || index}
                className={`chat-bubble ${isMine ? 'mine' : 'theirs'}`}
              >
                <p>{message.content}</p>
                {message.createdAt && (
                  <span>{new Date(message.createdAt).toLocaleTimeString()}</span>
                )}
              </div>
            )
          })
        )}
      </div>

      <form className="chat-input-row" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder="Type your message..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button
          type="submit"
          className="primary-button"
          disabled={!connected || sending || !content.trim() || !receiverId.trim()}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  )
}

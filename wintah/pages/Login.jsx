import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../src/context/AuthContext.jsx'

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/task'

  const [formData, setFormData] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const parsed = loginSchema.safeParse(formData)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid credentials')
      return
    }

    try {
      setLoading(true)
      await login(parsed.data)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.msg ||
          'Login failed. Please check your email and password.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-section">
      <div className="auth-intro">
        <p className="eyebrow">
          <span /> Account access
        </p>
        <h1>
          Welcome <em>back.</em>
        </h1>
        <p>Sign in to manage your tasks, upload attachments, and chat in real time.</p>
      </div>

      <form className="contact-form auth-card" onSubmit={handleSubmit} noValidate>
        <h2>Sign in</h2>

        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="primary-button auth-submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in'} <span aria-hidden="true">↗</span>
        </button>

        <p className="auth-switch">
          Need an account? <Link to="/register">Create one</Link>
        </p>
      </form>
    </section>
  )
}

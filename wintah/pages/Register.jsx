import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../src/context/AuthContext.jsx'

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const parsed = registerSchema.safeParse(formData)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your input')
      return
    }

    try {
      setLoading(true)
      await register(parsed.data)
      setSuccess('Account created! Redirecting to login...')
      setFormData({ name: '', email: '', password: '' })
      setTimeout(() => navigate('/login'), 900)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.msg ||
          'Registration failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-section">
      <div className="auth-intro">
        <p className="eyebrow">
          <span /> Get started
        </p>
        <h1>
          Create your <em>workspace.</em>
        </h1>
        <p>Register once to access private task tracking, AI assistance, and live messaging.</p>
      </div>

      <form className="contact-form auth-card" onSubmit={handleSubmit} noValidate>
        <h2>Create account</h2>

        <label>
          Full name
          <input
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </label>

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
            autoComplete="new-password"
            placeholder="Minimum 6 characters"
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
        {success && (
          <p className="form-success" role="status">
            {success}
          </p>
        )}

        <button type="submit" className="primary-button auth-submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'} <span aria-hidden="true">↗</span>
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </section>
  )
}

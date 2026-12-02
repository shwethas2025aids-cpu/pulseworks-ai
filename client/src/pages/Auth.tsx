import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { loginUser, registerUser } from '../services/api'

export default function Auth() {
  const navigate = useNavigate()
  const location = useLocation()
  const isRegister = location.pathname === '/register'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (isRegister) {
        await registerUser({ name, email, password })
      } else {
        await loginUser({ email, password })
      }

      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white p-8 rounded-xl shadow">
        <h1 className="text-2xl font-bold mb-6">
          {isRegister ? 'Create Account' : 'Welcome Back'}
        </h1>

        {isRegister && (
          <input
            className="w-full border rounded-lg p-3 mb-4"
            placeholder="Full Name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
        )}

        <input
          className="w-full border rounded-lg p-3 mb-4"
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />

        <input
          className="w-full border rounded-lg p-3 mb-4"
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          minLength={8}
          required
        />

        {error && <p className="text-red-600 mb-4">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white p-3 rounded-lg"
        >
          {loading ? 'Please wait...' : isRegister ? 'Register' : 'Login'}
        </button>

        <p className="text-center mt-5 text-sm">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <a
            href={isRegister ? '/login' : '/register'}
            className="text-blue-600 font-semibold"
          >
            {isRegister ? 'Login' : 'Register'}
          </a>
        </p>
      </form>
    </div>
  )
}
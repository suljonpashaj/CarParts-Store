import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { handleLogin } = useCart()
  const returnTo = location.state?.returnTo || '/brands'

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) return setError(data.message)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      await handleLogin()
      navigate(returnTo)
    } catch {
      setError('Something went wrong. Try again.')
    }
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center relative flex items-center"
      style={{ backgroundImage: "url('/bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-black/65" />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-8 flex items-center justify-between gap-12">

        {/* Left — branding */}
        <div className="hidden lg:block text-white max-w-lg">
          <p className="text-sm font-semibold tracking-[0.3em] uppercase text-white/50 mb-4">
            CarParts Store
          </p>
          <h1 className="text-7xl font-black uppercase leading-none mb-6">
            JOIN THE<br />MEMBERS<br />CLUB.
          </h1>
          <p className="text-white/60 text-lg leading-relaxed">
            Register today and instantly receive your Bronze membership — giving you 5% off every order from day one.
          </p>
        </div>

        {/* Right — register card */}
        <div className="w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 shrink-0">
          <h2 className="text-white text-2xl font-bold mb-1">Create Account</h2>
          <p className="text-white/50 text-sm mb-7">Join and start saving on parts</p>

          {error && (
            <div className="bg-red-500/20 border border-red-500/40 text-red-300 text-sm rounded-lg px-4 py-3 mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-white/60 text-xs uppercase tracking-wider block mb-1.5">Full Name</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Your full name"
                required
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-white/60 transition"
              />
            </div>
            <div>
              <label className="text-white/60 text-xs uppercase tracking-wider block mb-1.5">Email</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-white/60 transition"
              />
            </div>
            <div>
              <label className="text-white/60 text-xs uppercase tracking-wider block mb-1.5">Password</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min. 8 characters"
                required
                minLength={8}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-white/60 transition"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-white text-black font-bold py-3 rounded-lg hover:bg-white/90 transition tracking-wide mt-2"
            >
              CREATE ACCOUNT
            </button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-white/15" />
            <span className="text-white/30 text-xs">or</span>
            <div className="flex-1 h-px bg-white/15" />
          </div>

          <button
            onClick={() => navigate(returnTo)}
            className="w-full border border-white/20 text-white/70 py-3 rounded-lg hover:bg-white/10 hover:text-white transition text-sm"
          >
            Continue as Guest
          </button>

          <p className="text-center text-white/40 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" state={{ returnTo }} className="text-white font-semibold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

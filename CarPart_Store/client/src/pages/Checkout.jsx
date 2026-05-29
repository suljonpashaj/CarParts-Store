import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'

const COUNTRIES = [
  { name: 'Albania',              distance: 50,   cost: 3  },
  { name: 'Kosovo',               distance: 95,   cost: 5  },
  { name: 'North Macedonia',      distance: 160,  cost: 7  },
  { name: 'Montenegro',           distance: 210,  cost: 8  },
  { name: 'Serbia',               distance: 360,  cost: 10 },
  { name: 'Bosnia & Herzegovina', distance: 460,  cost: 12 },
  { name: 'Croatia',              distance: 560,  cost: 14 },
  { name: 'Slovenia',             distance: 700,  cost: 16 },
  { name: 'Greece',               distance: 490,  cost: 12 },
  { name: 'Bulgaria',             distance: 630,  cost: 14 },
  { name: 'Romania',              distance: 810,  cost: 16 },
  { name: 'Hungary',              distance: 910,  cost: 18 },
  { name: 'Austria',              distance: 1100, cost: 20 },
  { name: 'Switzerland',          distance: 1250, cost: 24 },
  { name: 'Germany',              distance: 1450, cost: 26 },
  { name: 'Czech Republic',       distance: 1150, cost: 22 },
  { name: 'Poland',               distance: 1200, cost: 22 },
  { name: 'Italy',                distance: 820,  cost: 18 },
  { name: 'France',               distance: 1620, cost: 30 },
  { name: 'Spain',                distance: 1900, cost: 34 },
  { name: 'Netherlands',          distance: 1650, cost: 30 },
  { name: 'Belgium',              distance: 1700, cost: 30 },
  { name: 'Sweden',               distance: 1900, cost: 34 },
  { name: 'Norway',               distance: 2100, cost: 38 },
  { name: 'United Kingdom',       distance: 2000, cost: 36 },
  { name: 'Other',                distance: 2500, cost: 45 },
]

const TIER_LABELS = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' }

const formatCard   = v => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
const formatExpiry = v => {
  const d = v.replace(/\D/g, '').slice(0, 4)
  return d.length >= 2 ? d.slice(0, 2) + '/' + d.slice(2) : d
}

const inputClass =
  'w-full bg-[#1a1a1a] border border-white/10 rounded px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40 transition'
const labelClass = 'text-white/40 text-xs uppercase tracking-wider block mb-1.5'

const SHIPPING_STORAGE_KEY = uid => `shipping_info_${uid}`

export default function Checkout() {
  const navigate    = useNavigate()
  const { cart, cartLoaded, total, clearCart } = useCart()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const [shipping, setShipping] = useState({
    fullName: user?.name || '', email: '', address: '', city: '', country: '', postalCode: '',
  })
  const [payment, setPayment] = useState({ cardNumber: '', expiry: '', cvv: '', nameOnCard: '' })
  const [errors, setErrors]   = useState({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)

  // Load saved shipping info for logged-in users
  useEffect(() => {
    if (!user) return
    const saved = JSON.parse(localStorage.getItem(SHIPPING_STORAGE_KEY(user.id)) || 'null')
    if (saved) setShipping(s => ({ ...s, ...saved }))
  }, [])

  // Guard: redirect to cart if cart is empty (only after cart has loaded)
  useEffect(() => {
    if (!cartLoaded || success) return
    if (cart.length === 0) navigate('/cart')
  }, [cartLoaded, cart.length, success])

  const selectedCountry = useMemo(
    () => COUNTRIES.find(c => c.name === shipping.country) || null,
    [shipping.country]
  )
  const shippingCost = selectedCountry?.cost ?? 0
  const grandTotal   = total + shippingCost

  const hasDiscount   = cart.some(i => i.unitPrice < i.originalPrice)
  const originalTotal = cart.reduce((s, i) => s + i.originalPrice * i.quantity, 0)

  const validate = () => {
    const e = {}
    if (!shipping.fullName.trim())   e.fullName   = 'Required'
    if (!shipping.email.trim())      e.email      = 'Required'
    if (!shipping.address.trim())    e.address    = 'Required'
    if (!shipping.city.trim())       e.city       = 'Required'
    if (!shipping.country)           e.country    = 'Required'
    if (!shipping.postalCode.trim()) e.postalCode = 'Required'

    const digits = payment.cardNumber.replace(/\s/g, '')
    if (digits.length !== 16)                        e.cardNumber = 'Must be 16 digits'
    if (!/^\d{2}\/\d{2}$/.test(payment.expiry))     e.expiry     = 'Use MM/YY'
    if (!/^\d{3,4}$/.test(payment.cvv))             e.cvv        = '3 digits'
    if (!payment.nameOnCard.trim())                  e.nameOnCard = 'Required'
    return e
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setLoading(true)

    try {
      const token = localStorage.getItem('token')
      const last4 = payment.cardNumber.replace(/\s/g, '').slice(-4)
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {}
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          items: cart,
          shipping: { ...shipping, distanceKm: selectedCountry?.distance || 0 },
          paymentLast4: last4,
          subtotal: total,
          shippingCost,
          total: grandTotal,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)

      // Save shipping info for next time
      if (user) {
        localStorage.setItem(SHIPPING_STORAGE_KEY(user.id), JSON.stringify(shipping))
      }

      // Update user tier in localStorage if it changed
      if (data.newTier) {
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
        currentUser.discountTier = data.newTier
        localStorage.setItem('user', JSON.stringify(currentUser))
      }

      clearCart()
      setSuccess({ orderId: data.order._id, last4, newTier: data.newTier })
    } catch (err) {
      setErrors({ submit: err.message || 'Something went wrong. Try again.' })
    } finally {
      setLoading(false)
    }
  }

  // ── Loading state (waiting for cart to load) ────────────────────────────────
  if (!cartLoaded) {
    return <div className="min-h-screen bg-[#111]" />
  }

  // ── Success screen ──────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-screen bg-[#111] text-white flex flex-col">
        <div className="sticky top-0 z-30 bg-[#111]/95 backdrop-blur-sm border-b border-white/8">
          <div className="max-w-7xl mx-auto px-6 h-14 flex items-center">
            <span className="text-white font-black text-lg tracking-[0.25em] uppercase">CarParts</span>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center mx-auto mb-8">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h1 className="text-3xl font-black uppercase tracking-tight mb-3">Order Placed</h1>
            <p className="text-white/40 text-sm leading-relaxed mb-1">
              Paid with card ending in <span className="text-white/70">{success.last4}</span>
            </p>
            <p className="text-white/25 text-xs tracking-wide mb-4">
              Order #{success.orderId.slice(-8).toUpperCase()}
            </p>
            {success.newTier && (
              <p className="text-xs tracking-widest uppercase mb-8"
                style={{ color: success.newTier === 'gold' ? '#C8A951' : success.newTier === 'silver' ? '#C0C0C0' : '#CD7F32' }}>
                Tier upgraded to {TIER_LABELS[success.newTier]}
              </p>
            )}
            <div className="flex flex-col gap-3">
              {user && (
                <button
                  onClick={() => navigate('/orders', { replace: true })}
                  className="w-full py-3 bg-white text-black text-xs font-black tracking-[0.2em] uppercase hover:opacity-80 transition"
                >
                  View My Orders
                </button>
              )}
              <button
                onClick={() => navigate('/brands', { replace: true })}
                className={`w-full py-3 text-xs tracking-widest uppercase transition ${user ? 'text-white/30 hover:text-white/60' : 'bg-white text-black font-black tracking-[0.2em] hover:opacity-80'}`}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Checkout form ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#111] text-white">

      {/* Header */}
      <div className="sticky top-0 z-30 bg-[#111]/95 backdrop-blur-sm border-b border-white/8">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center gap-4">
          <button onClick={() => navigate('/cart')} className="text-white/40 hover:text-white transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <span className="text-white font-black text-lg tracking-[0.25em] uppercase">CarParts</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">

        <div className="mb-10">
          <h1 className="text-4xl font-black uppercase tracking-tight">Checkout</h1>
          <p className="text-white/30 text-sm mt-1 tracking-wide">Complete your order</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-16">

            {/* ── Left: forms ── */}
            <div className="flex flex-col gap-10">

              {/* Delivery section */}
              <div>
                <p className="text-xs tracking-[0.25em] uppercase text-white/40 mb-6 pb-4 border-b border-white/8">
                  Delivery Information
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Full Name</label>
                    <input
                      className={inputClass}
                      placeholder="John Doe"
                      value={shipping.fullName}
                      onChange={e => setShipping(s => ({ ...s, fullName: e.target.value }))}
                    />
                    {errors.fullName && <p className="text-red-400/70 text-xs mt-1">{errors.fullName}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Email Address</label>
                    <input
                      type="email"
                      className={inputClass}
                      placeholder="john@example.com"
                      value={shipping.email}
                      onChange={e => setShipping(s => ({ ...s, email: e.target.value }))}
                    />
                    {errors.email && <p className="text-red-400/70 text-xs mt-1">{errors.email}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Street Address</label>
                    <input
                      className={inputClass}
                      placeholder="123 Main Street"
                      value={shipping.address}
                      onChange={e => setShipping(s => ({ ...s, address: e.target.value }))}
                    />
                    {errors.address && <p className="text-red-400/70 text-xs mt-1">{errors.address}</p>}
                  </div>

                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      className={inputClass}
                      placeholder="Tirana"
                      value={shipping.city}
                      onChange={e => setShipping(s => ({ ...s, city: e.target.value }))}
                    />
                    {errors.city && <p className="text-red-400/70 text-xs mt-1">{errors.city}</p>}
                  </div>

                  <div>
                    <label className={labelClass}>Postal Code</label>
                    <input
                      className={inputClass}
                      placeholder="1001"
                      value={shipping.postalCode}
                      onChange={e => setShipping(s => ({ ...s, postalCode: e.target.value }))}
                    />
                    {errors.postalCode && <p className="text-red-400/70 text-xs mt-1">{errors.postalCode}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Country</label>
                    <select
                      className={inputClass + ' cursor-pointer'}
                      value={shipping.country}
                      onChange={e => setShipping(s => ({ ...s, country: e.target.value }))}
                      style={{ backgroundColor: '#1a1a1a' }}
                    >
                      <option value="" disabled>Select country</option>
                      {COUNTRIES.map(c => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                    {errors.country && <p className="text-red-400/70 text-xs mt-1">{errors.country}</p>}
                    {selectedCountry && (
                      <p className="text-white/25 text-xs mt-2 tracking-wide">
                        ~{selectedCountry.distance} km from Tirana · Shipping: €{selectedCountry.cost.toFixed(2)}
                      </p>
                    )}
                  </div>

                </div>
              </div>

              {/* Payment section */}
              <div>
                <p className="text-xs tracking-[0.25em] uppercase text-white/40 mb-6 pb-4 border-b border-white/8">
                  Payment
                </p>

                {/* Card visual */}
                <div className="bg-[#1a1a1a] border border-white/8 rounded-xl p-5 mb-6 relative overflow-hidden">
                  <div className="absolute inset-0 opacity-5"
                    style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, white 0%, transparent 60%)' }} />
                  <div className="flex justify-between items-start mb-8">
                    <div className="w-10 h-7 bg-white/10 rounded-sm" />
                    <span className="text-white/30 text-xs tracking-widest uppercase">
                      {payment.cardNumber.replace(/\s/g, '')[0] === '4' ? 'VISA'
                        : payment.cardNumber.replace(/\s/g, '')[0] === '5' ? 'MASTERCARD'
                        : 'CARD'}
                    </span>
                  </div>
                  <p className="text-white/60 text-lg tracking-[0.2em] font-mono mb-4">
                    {payment.cardNumber || '•••• •••• •••• ••••'}
                  </p>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-white/25 text-xs uppercase tracking-wider mb-0.5">Card Holder</p>
                      <p className="text-white/60 text-sm tracking-wide">{payment.nameOnCard || '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white/25 text-xs uppercase tracking-wider mb-0.5">Expires</p>
                      <p className="text-white/60 text-sm">{payment.expiry || 'MM/YY'}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Card Number</label>
                    <input
                      className={inputClass + ' font-mono tracking-widest'}
                      placeholder="1234 5678 9012 3456"
                      value={payment.cardNumber}
                      onChange={e => setPayment(p => ({ ...p, cardNumber: formatCard(e.target.value) }))}
                    />
                    {errors.cardNumber && <p className="text-red-400/70 text-xs mt-1">{errors.cardNumber}</p>}
                  </div>

                  <div>
                    <label className={labelClass}>Expiry Date</label>
                    <input
                      className={inputClass + ' font-mono'}
                      placeholder="MM/YY"
                      value={payment.expiry}
                      onChange={e => setPayment(p => ({ ...p, expiry: formatExpiry(e.target.value) }))}
                    />
                    {errors.expiry && <p className="text-red-400/70 text-xs mt-1">{errors.expiry}</p>}
                  </div>

                  <div>
                    <label className={labelClass}>CVV</label>
                    <input
                      className={inputClass + ' font-mono tracking-widest'}
                      placeholder="•••"
                      maxLength={4}
                      value={payment.cvv}
                      onChange={e => setPayment(p => ({ ...p, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    />
                    {errors.cvv && <p className="text-red-400/70 text-xs mt-1">{errors.cvv}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Name on Card</label>
                    <input
                      className={inputClass}
                      placeholder="John Doe"
                      value={payment.nameOnCard}
                      onChange={e => setPayment(p => ({ ...p, nameOnCard: e.target.value }))}
                    />
                    {errors.nameOnCard && <p className="text-red-400/70 text-xs mt-1">{errors.nameOnCard}</p>}
                  </div>

                </div>
              </div>

              {errors.submit && (
                <p className="text-red-400/70 text-sm border border-red-500/20 rounded px-4 py-3 bg-red-500/5">
                  {errors.submit}
                </p>
              )}
            </div>

            {/* ── Right: order summary ── */}
            <div className="lg:pt-10">
              <div className="bg-[#161616] border border-white/8 p-8 sticky top-24">

                <h2 className="text-xs tracking-[0.25em] uppercase text-white/40 mb-6">Order Summary</h2>

                <div className="flex flex-col gap-3 mb-6 pb-6 border-b border-white/8">
                  {cart.map(item => (
                    <div key={item.partId} className="flex items-start justify-between gap-4">
                      <p className="text-xs text-white/40 leading-relaxed flex-1">
                        {item.name}
                        <span className="text-white/20"> × {item.quantity}</span>
                      </p>
                      <span className="text-xs text-white/60 shrink-0">
                        €{(item.unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-3 mb-8">
                  {hasDiscount && (
                    <div className="flex justify-between text-xs text-white/30">
                      <span>Original subtotal</span>
                      <span className="line-through">€{originalTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {hasDiscount && (
                    <div className="flex justify-between text-xs text-green-400/70">
                      <span>Member discount</span>
                      <span>−€{(originalTotal - total).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-white/30">
                    <span>Subtotal</span>
                    <span>€{total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-white/30 pb-4 border-b border-white/8">
                    <span>Shipping</span>
                    <span>{selectedCountry ? `€${shippingCost.toFixed(2)}` : '—'}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-1">
                    <span className="text-sm tracking-widest uppercase text-white/60">Total</span>
                    <span className="text-2xl font-black text-white">€{grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-white text-black text-xs font-black tracking-[0.2em] uppercase transition-opacity hover:opacity-80 disabled:opacity-40"
                >
                  {loading ? 'Placing Order…' : 'Place Order'}
                </button>

                <p className="text-center text-white/20 text-xs mt-4 tracking-wide">
                  Any card details are accepted for demo purposes
                </p>
              </div>
            </div>

          </div>
        </form>
      </div>
    </div>
  )
}

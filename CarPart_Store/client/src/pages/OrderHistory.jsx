import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const STATUS_STYLES = {
  paid:      'text-green-400/80 bg-green-400/8',
  fulfilled: 'text-blue-400/80 bg-blue-400/8',
  shipped:   'text-blue-400/80 bg-blue-400/8',
  completed: 'text-white/50 bg-white/5',
  cancelled: 'text-red-400/70 bg-red-400/8',
  pending:   'text-yellow-400/70 bg-yellow-400/8',
}

const SHIP_STYLES = {
  preparing:  'text-yellow-400/70',
  dispatched: 'text-blue-400/70',
  delivered:  'text-green-400/70',
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function OrderHistory() {
  const navigate = useNavigate()
  const user  = JSON.parse(localStorage.getItem('user') || 'null')
  const token = localStorage.getItem('token')

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState({})

  useEffect(() => {
    if (!user || !token) { navigate('/login', { state: { returnTo: '/orders' } }); return }
    fetch('/api/orders', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => setOrders(data.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const toggle = id => setExpanded(e => ({ ...e, [id]: !e[id] }))

  return (
    <div className="min-h-screen bg-[#111] text-white">

      {/* Header */}
      <div className="sticky top-0 z-30 bg-[#111]/95 backdrop-blur-sm border-b border-white/8">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="text-white/40 hover:text-white transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <span className="text-white font-black text-lg tracking-[0.25em] uppercase">CarParts</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12">

        <div className="mb-10">
          <h1 className="text-4xl font-black uppercase tracking-tight">My Orders</h1>
          <p className="text-white/30 text-sm mt-1 tracking-wide">
            {loading ? '' : orders.length === 0 ? 'No orders yet' : `${orders.length} order${orders.length !== 1 ? 's' : ''}`}
          </p>
        </div>

        {loading ? (
          <div className="py-32 text-center text-white/20 text-sm tracking-widest uppercase">Loading…</div>
        ) : orders.length === 0 ? (

          <div className="flex flex-col items-center py-32 gap-6">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            <p className="text-white/20 text-sm tracking-[0.25em] uppercase">No orders yet</p>
            <button
              onClick={() => navigate('/brands')}
              className="text-xs tracking-widest uppercase text-white/40 hover:text-white border-b border-white/20 hover:border-white/50 pb-0.5 transition-colors"
            >
              Start Shopping
            </button>
          </div>

        ) : (
          <div className="flex flex-col gap-4">
            {orders.map(order => (
              <div key={order._id} className="bg-[#1e1e1e]">

                {/* Order header row */}
                <button
                  onClick={() => toggle(order._id)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 hover:bg-white/[0.06] transition-colors"
                >
                  <div className="flex items-center gap-6 flex-wrap">
                    <div>
                      <p className="text-xs text-white/25 tracking-widest uppercase mb-0.5">Order</p>
                      <p className="text-sm text-white/70 font-mono">#{order._id.slice(-8).toUpperCase()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-white/25 tracking-widest uppercase mb-0.5">Date</p>
                      <p className="text-sm text-white/70">{formatDate(order.createdAt)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-white/25 tracking-widest uppercase mb-0.5">Items</p>
                      <p className="text-sm text-white/70">
                        {order.items.reduce((s, i) => s + i.quantity, 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/25 tracking-widest uppercase mb-0.5">Total</p>
                      <p className="text-sm text-white font-semibold">€{order.total.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-xs tracking-widest uppercase px-2.5 py-1 rounded-sm ${STATUS_STYLES[order.status] || STATUS_STYLES.pending}`}>
                      {order.status}
                    </span>
                    <svg
                      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5"
                      className={`transition-transform ${expanded[order._id] ? 'rotate-180' : ''}`}
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                </button>

                {/* Expanded details */}
                {expanded[order._id] && (
                  <div className="border-t border-white/5 px-6 py-6 bg-[#191919]">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                      {/* Items */}
                      <div>
                        <p className="text-xs tracking-[0.2em] uppercase text-white/25 mb-4">Items</p>
                        <div className="flex flex-col gap-4">
                          {order.items.map((item, i) => {
                            const img = item.imageUrl
                              || (item.category ? `/parts/${item.category.toLowerCase()}-${item.imageIndex || 1}.jpg` : null)
                            return (
                              <div key={i} className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-[#111] shrink-0 overflow-hidden">
                                  {img && <img src={img} alt={item.name} className="w-full h-full object-cover" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-white/25 uppercase tracking-wider mb-0.5">
                                    {item.brand} · {item.category}
                                  </p>
                                  <p className="text-sm text-white/75 truncate">{item.name}</p>
                                  <p className="text-xs text-white/35 mt-0.5">
                                    {item.quantity} × €{item.unitPrice.toFixed(2)}
                                  </p>
                                </div>
                                <p className="text-sm text-white/60 shrink-0">€{item.lineTotal.toFixed(2)}</p>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* Shipping + payment info */}
                      <div className="flex flex-col gap-6">
                        <div>
                          <p className="text-xs tracking-[0.2em] uppercase text-white/25 mb-3">Delivery</p>
                          <div className="text-sm text-white/50 leading-relaxed">
                            <p>{order.shipping?.fullName}</p>
                            <p>{order.shipping?.address}</p>
                            <p>{order.shipping?.city}, {order.shipping?.postalCode}</p>
                            <p>{order.shipping?.country}</p>
                          </div>
                          {order.shipping?.status && (
                            <p className={`text-xs mt-2 tracking-widest uppercase ${SHIP_STYLES[order.shipping.status]}`}>
                              {order.shipping.status}
                            </p>
                          )}
                        </div>

                        <div>
                          <p className="text-xs tracking-[0.2em] uppercase text-white/25 mb-3">Payment</p>
                          <p className="text-sm text-white/50">
                            Card ending in{' '}
                            <span className="text-white/70 font-mono">{order.payment?.last4 || '••••'}</span>
                          </p>
                        </div>

                        <div className="border-t border-white/8 pt-4 flex flex-col gap-2">
                          <div className="flex justify-between text-xs text-white/30">
                            <span>Subtotal</span>
                            <span>€{order.subtotal.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-xs text-white/30">
                            <span>Shipping</span>
                            <span>€{(order.shippingCost ?? order.shipping?.cost ?? 0).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-sm text-white font-semibold pt-1">
                            <span>Total</span>
                            <span>€{order.total.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

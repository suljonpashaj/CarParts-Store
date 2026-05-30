import { useEffect, useState, useMemo } from 'react'
import OrderMap from '../../components/OrderMap'

const STATUS_STYLES = {
  paid:      'text-green-400/80',
  fulfilled: 'text-blue-400/70',
  shipped:   'text-blue-400/70',
  completed: 'text-white/40',
  cancelled: 'text-red-400/60',
  pending:   'text-yellow-400/70',
}

const SHIP_STYLES = {
  preparing:  'text-yellow-400/60',
  dispatched: 'text-blue-400/60',
  delivered:  'text-green-400/60',
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const SHIP_STEPS = ['preparing', 'dispatched', 'delivered']

export default function AdminOrders() {
  const token = localStorage.getItem('token')
  const [orders, setOrders]   = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [statusF, setStatusF] = useState('')
  const [expanded, setExpanded] = useState({})
  const [updating, setUpdating] = useState({})

  useEffect(() => {
    fetch('/api/admin/orders', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setOrders(d.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    return orders.filter(o => {
      if (statusF && o.status !== statusF) return false
      if (search) {
        const q = search.toLowerCase()
        return (
          o._id.toLowerCase().includes(q) ||
          (o.userId?.name || '').toLowerCase().includes(q) ||
          (o.userId?.email || '').toLowerCase().includes(q) ||
          (o.shipping?.fullName || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [orders, search, statusF])

  const toggle = id => setExpanded(e => ({ ...e, [id]: !e[id] }))

  const updateShippingStatus = async (orderId, status) => {
    setUpdating(u => ({ ...u, [orderId]: true }))
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      })
      if (res.ok) {
        setOrders(prev => prev.map(o =>
          o._id === orderId ? { ...o, shipping: { ...o.shipping, status } } : o
        ))
      }
    } catch {}
    setUpdating(u => ({ ...u, [orderId]: false }))
  }

  const totalRevenue = filtered.reduce((s, o) => s + o.total, 0)

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tight">Orders</h1>
          <p className="text-white/30 text-sm mt-1">{orders.length} orders · €{totalRevenue.toFixed(2)} shown</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[220px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input type="text" placeholder="Search order ID, customer name…"
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#161616] border border-white/8 pl-9 pr-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-white/30 transition"
          />
        </div>
        <div className="relative">
          <select value={statusF} onChange={e => setStatusF(e.target.value)}
            className="appearance-none bg-[#161616] border border-white/8 pl-4 pr-10 py-2.5 text-sm text-white/60 focus:outline-none"
            style={{ backgroundColor: '#161616' }}>
            <option value="">All Statuses</option>
            {['paid','fulfilled','shipped','completed','cancelled','pending'].map(s => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
        </div>
        {(search || statusF) && (
          <button onClick={() => { setSearch(''); setStatusF('') }}
            className="text-xs text-white/30 hover:text-white/60 tracking-widest uppercase transition">Clear</button>
        )}
      </div>

      {loading ? (
        <div className="py-24 text-center text-white/20 text-xs tracking-widest uppercase">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="py-24 text-center text-white/15 text-xs tracking-widest uppercase">No orders found</div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map(order => (
            <div key={order._id} className="bg-[#1a1a1a]">

              {/* Row */}
              <button onClick={() => toggle(order._id)}
                className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors">
                <div className="flex items-center gap-6 flex-wrap min-w-0">
                  <span className="font-mono text-xs text-white/30 shrink-0">#{order._id.slice(-8).toUpperCase()}</span>
                  <span className="text-sm text-white/70 truncate max-w-[180px]">
                    {order.userId?.name || order.shipping?.fullName || '—'}
                  </span>
                  <span className="text-xs text-white/30 shrink-0">{formatDate(order.createdAt)}</span>
                  <span className="text-xs text-white/30 shrink-0">
                    {order.items.reduce((s, i) => s + i.quantity, 0)} items
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-sm font-semibold text-white/80">€{order.total.toFixed(2)}</span>
                  <span className={`text-xs tracking-widest uppercase ${STATUS_STYLES[order.status] || 'text-white/30'}`}>
                    {order.status}
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"
                    className={`transition-transform shrink-0 ${expanded[order._id] ? 'rotate-180' : ''}`}>
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </button>

              {/* Expanded */}
              {expanded[order._id] && (
                <div className="border-t border-white/5 px-6 py-6 bg-[#161616]">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

                    {/* Items */}
                    <div className="md:col-span-2">
                      <p className="text-xs tracking-[0.2em] uppercase text-white/25 mb-3">Items</p>
                      <div className="flex flex-col gap-3">
                        {order.items.map((item, i) => {
                          const itemImg = item.imageUrl
                            || (item.category ? `/parts/${item.category.toLowerCase()}-${item.imageIndex || 1}.jpg` : null)
                          return (
                          <div key={i} className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-[#111] shrink-0 overflow-hidden">
                              {itemImg && (
                                <img src={itemImg} alt={item.name} className="w-full h-full object-cover" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-white/25 uppercase tracking-wider">{item.brand} · {item.category}</p>
                              <p className="text-sm text-white/70 truncate">{item.name}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs text-white/30">{item.quantity} × €{item.unitPrice.toFixed(2)}</p>
                              <p className="text-sm text-white/60 font-medium">€{item.lineTotal.toFixed(2)}</p>
                            </div>
                          </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Info */}
                    <div className="flex flex-col gap-5">
                      <div>
                        <p className="text-xs tracking-[0.2em] uppercase text-white/25 mb-2">Delivery</p>
                        <div className="text-xs text-white/45 leading-relaxed mb-3">
                          <p>{order.shipping?.fullName}</p>
                          <p>{order.shipping?.address}</p>
                          <p>{order.shipping?.city}, {order.shipping?.postalCode}</p>
                          <p>{order.shipping?.country}</p>
                        </div>
                        {/* Delivery map */}
                        <div className="mt-3 mb-3">
                          <OrderMap
                            lat={order.shipping?.lat}
                            lng={order.shipping?.lng}
                            distanceKm={order.shipping?.distanceKm}
                            country={order.shipping?.country}
                          />
                        </div>

                        {/* Shipping status stepper */}
                        <div className="flex items-center gap-1">
                          {SHIP_STEPS.map((step, i) => {
                            const current = order.shipping?.status || 'preparing'
                            const currentIdx = SHIP_STEPS.indexOf(current)
                            const isDone = i <= currentIdx
                            const isActive = step === current
                            return (
                              <button
                                key={step}
                                disabled={updating[order._id]}
                                onClick={() => updateShippingStatus(order._id, step)}
                                className={`px-2.5 py-1 text-xs tracking-widest uppercase transition-colors rounded-sm ${
                                  isActive
                                    ? 'bg-white/15 text-white'
                                    : isDone
                                    ? 'text-white/40 hover:bg-white/8'
                                    : 'text-white/20 hover:bg-white/5 hover:text-white/40'
                                } disabled:opacity-40`}
                              >
                                {step}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs tracking-[0.2em] uppercase text-white/25 mb-2">Payment</p>
                        <p className="text-xs text-white/45">
                          Card ending in <span className="font-mono text-white/60">{order.payment?.last4 || '••••'}</span>
                        </p>
                      </div>
                      <div className="border-t border-white/8 pt-3 flex flex-col gap-1.5">
                        <div className="flex justify-between text-xs text-white/30">
                          <span>Subtotal</span><span>€{order.subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-white/30">
                          <span>Shipping</span>
                          <span>€{(order.shippingCost ?? order.shipping?.cost ?? 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm text-white font-semibold pt-1">
                          <span>Total</span><span>€{order.total.toFixed(2)}</span>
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
  )
}

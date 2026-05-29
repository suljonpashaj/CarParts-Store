import { useEffect, useState, useCallback } from 'react'

const TIER_COLORS = { bronze: '#CD7F32', silver: '#C0C0C0', gold: '#C8A951' }

// Shipping status display (matches what admin sets on each order)
const SHIP_STATUS_MAP = {
  preparing:  { label: 'Preparing',  color: '#facc15' },
  dispatched: { label: 'Dispatched', color: '#60a5fa' },
  delivered:  { label: 'Delivered',  color: '#4ade80' },
}

// Used only for the recent-orders list (order-level status)
const ORDER_STATUS_MAP = {
  paid:      { label: 'Processing', color: '#facc15' },
  pending:   { label: 'Pending',    color: 'rgba(255,255,255,0.3)' },
  fulfilled: { label: 'In Transit', color: '#60a5fa' },
  shipped:   { label: 'In Transit', color: '#60a5fa' },
  completed: { label: 'Delivered',  color: '#4ade80' },
  cancelled: { label: 'Cancelled',  color: '#f87171' },
}

function HBar({ label, value, max, color }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-white/35 w-24 shrink-0 tracking-wide capitalize truncate">{label}</span>
      <div className="flex-1 h-1 bg-white/8 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs text-white/35 w-5 text-right shrink-0">{value}</span>
    </div>
  )
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const PERIODS = [
  { key: 'week',  label: 'Week'  },
  { key: 'month', label: 'Month' },
  { key: 'year',  label: 'Year'  },
  { key: 'all',   label: 'All'   },
]

export default function AdminDashboard() {
  const [stats, setStats]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('all')
  const token = localStorage.getItem('token')

  const load = useCallback((p) => {
    setLoading(true)
    fetch(`/api/admin/stats?period=${p}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load(period) }, [period])

  const statusMax = Math.max(...Object.values(stats?.ordersByStatus || {}).map(v => v), 1)
  const brandMax     = Math.max(...(stats?.partsByBrand || []).map(b => b.count), 1)
  const tierMax      = Math.max(...Object.values(stats?.tierDistribution || {}).map(v => v), 1)

  return (
    <div className="flex flex-col gap-6">

      {/* Title + period filter */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tight">Dashboard</h1>
          <p className="text-white/30 text-sm mt-0.5 tracking-wide">Store overview</p>
        </div>
        <div className="flex items-center gap-1 bg-[#1a1a1a] border border-white/8 p-1">
          {PERIODS.map(p => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-4 py-1.5 text-xs tracking-[0.15em] uppercase transition-colors ${
                period === p.key ? 'bg-white text-black font-bold' : 'text-white/35 hover:text-white/60'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !stats ? (
        <div className="py-24 text-center text-white/20 text-xs tracking-widest uppercase">Loading…</div>
      ) : !stats ? (
        <div className="py-24 text-center text-white/20 text-xs tracking-widest uppercase">Failed to load</div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                label: 'Revenue',
                value: `€${(stats.totalRevenue || 0).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              },
              { label: 'Orders',           value: stats.totalOrders },
              { label: 'Registered Users', value: stats.totalUsers },
              {
                label: 'Stock Alerts',
                value: stats.lowStock + stats.outOfStock,
                sub: `${stats.outOfStock} out · ${stats.lowStock} low`,
              },
            ].map(card => (
              <div key={card.label} className="bg-[#161616] border border-white/8 px-5 py-4">
                <p className="text-xs tracking-[0.18em] uppercase text-white/30 mb-2">{card.label}</p>
                <p className="text-2xl font-black text-white tracking-tight">{card.value}</p>
                {card.sub && <p className="text-xs text-white/20 mt-1 tracking-wide">{card.sub}</p>}
              </div>
            ))}
          </div>

          {/* Three info panels */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

            {/* Orders by shipping status */}
            <div className="bg-[#161616] border border-white/8 px-5 py-4">
              <p className="text-xs tracking-[0.18em] uppercase text-white/30 mb-4">Delivery Status</p>
              {Object.keys(stats?.ordersByStatus || {}).length === 0 ? (
                <p className="text-white/15 text-xs tracking-widest uppercase py-4 text-center">No orders</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {['preparing', 'dispatched', 'delivered'].map(key => {
                    const count = stats.ordersByStatus?.[key] || 0
                    const { label, color } = SHIP_STATUS_MAP[key]
                    return <HBar key={key} label={label} value={count} max={statusMax} color={color} />
                  })}
                </div>
              )}
            </div>

            {/* Parts by brand */}
            <div className="bg-[#161616] border border-white/8 px-5 py-4">
              <p className="text-xs tracking-[0.18em] uppercase text-white/30 mb-4">Parts by Brand</p>
              <div className="flex flex-col gap-3">
                {(stats.partsByBrand || []).map(b => (
                  <HBar key={b.brand} label={b.brand} value={b.count} max={brandMax} color="rgba(255,255,255,0.3)" />
                ))}
              </div>
            </div>

            {/* User tiers */}
            <div className="bg-[#161616] border border-white/8 px-5 py-4">
              <p className="text-xs tracking-[0.18em] uppercase text-white/30 mb-4">User Tiers</p>
              {Object.keys(stats.tierDistribution || {}).length === 0 ? (
                <p className="text-white/15 text-xs tracking-widest uppercase py-4 text-center">No data</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {['bronze', 'silver', 'gold'].map(tier => {
                    const count = stats.tierDistribution?.[tier] || 0
                    if (count === 0) return null
                    return <HBar key={tier} label={tier} value={count} max={tierMax} color={TIER_COLORS[tier]} />
                  })}
                  {(stats.tierDistribution?.none || 0) > 0 && (
                    <HBar label="No tier" value={stats.tierDistribution.none} max={tierMax} color="rgba(255,255,255,0.2)" />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Recent orders */}
          <div className="bg-[#161616] border border-white/8 px-5 py-4">
            <p className="text-xs tracking-[0.18em] uppercase text-white/30 mb-3">Recent Orders</p>
            {(stats.recentOrders || []).length === 0 ? (
              <p className="text-white/15 text-xs tracking-widest uppercase py-4 text-center">No orders yet</p>
            ) : (
              <div>
                {(stats.recentOrders || []).map((o, i) => {
                  const shipStatus = o.shipping?.status || 'preparing'
                  const { label, color } = SHIP_STATUS_MAP[shipStatus] || { label: shipStatus, color: 'rgba(255,255,255,0.3)' }
                  return (
                    <div key={o._id} className={`flex items-center justify-between py-2.5 gap-4 ${i < stats.recentOrders.length - 1 ? 'border-b border-white/5' : ''}`}>
                      <div className="flex items-center gap-5 min-w-0">
                        <span className="font-mono text-xs text-white/20 shrink-0">#{o._id.slice(-6).toUpperCase()}</span>
                        <span className="text-sm text-white/55 truncate">
                          {o.userId?.name || o.shipping?.fullName || 'Guest'}
                        </span>
                        <span className="text-xs text-white/25 shrink-0 hidden sm:block">{formatDate(o.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-sm font-semibold text-white/70">€{o.total.toFixed(2)}</span>
                        <span className="text-xs tracking-widest uppercase" style={{ color }}>{label}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

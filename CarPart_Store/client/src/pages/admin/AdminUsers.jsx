import { useEffect, useState, useMemo, useCallback } from 'react'

const TIERS = ['bronze', 'silver', 'gold']
const TIER_COLORS = { bronze: '#CD7F32', silver: '#C0C0C0', gold: '#C8A951' }

const EMPTY_FORM = { name: '', email: '', password: '', role: 'client', discountTier: 'bronze' }

const inputCls = 'w-full bg-[#111] border border-white/10 rounded px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40 transition'
const labelCls = 'text-white/40 text-xs uppercase tracking-wider block mb-1.5'

function TierBadge({ tier }) {
  if (!tier) return <span className="text-xs text-white/20">—</span>
  return (
    <span className="text-xs capitalize tracking-widest uppercase" style={{ color: TIER_COLORS[tier] || 'rgba(255,255,255,0.3)' }}>
      {tier}
    </span>
  )
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AdminUsers() {
  const token = localStorage.getItem('token')
  const [users, setUsers]     = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [tierF, setTierF]     = useState('')
  const [roleF, setRoleF]     = useState('')
  const [modal, setModal]     = useState(null)  // null | 'add' | 'edit'
  const [form, setForm]       = useState(EMPTY_FORM)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')
  const [deleteId, setDeleteId]   = useState(null)
  const [copied,   setCopied]     = useState(null)  // userId whose key was just copied

  const load = () => {
    setLoading(true)
    fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setUsers(d.users || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const filtered = useMemo(() => {
    return users.filter(u => {
      if (tierF && u.discountTier !== tierF) return false
      if (roleF && u.role !== roleF) return false
      if (search) {
        const q = search.toLowerCase()
        return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      }
      return true
    })
  }, [users, search, tierF, roleF])

  const openAdd  = () => { setForm(EMPTY_FORM); setError(''); setModal('add') }
  const openEdit = user => {
    setForm({ name: user.name, email: user.email, password: '', role: user.role,
              discountTier: user.discountTier || '', _id: user._id })
    setError('')
    setModal('edit')
  }

  const handleSave = async () => {
    if (!form.name || !form.email) { setError('Name and email are required.'); return }
    if (modal === 'add' && !form.password) { setError('Password is required.'); return }
    setSaving(true); setError('')
    try {
      const url    = modal === 'add' ? '/api/admin/users' : `/api/admin/users/${form._id}`
      const method = modal === 'add' ? 'POST' : 'PUT'
      const body   = { ...form }
      if (modal === 'edit' && !body.password) delete body.password
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.message); return }
      setModal(null)
      load()
    } catch { setError('Something went wrong.') }
    finally  { setSaving(false) }
  }

  const handleDelete = async id => {
    try {
      await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      })
      setDeleteId(null)
      load()
    } catch {}
  }

  const f = (key, val) => setForm(p => ({ ...p, [key]: val }))

  const copyApiKey = useCallback((user) => {
    if (!user.apiKey) return
    navigator.clipboard.writeText(user.apiKey)
    setCopied(user._id)
    setTimeout(() => setCopied(null), 2000)
  }, [])

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tight">Users</h1>
          <p className="text-white/30 text-sm mt-1">{users.length} registered users</p>
        </div>
        <button onClick={openAdd}
          className="px-5 py-2.5 bg-white text-black text-xs font-black tracking-[0.15em] uppercase hover:opacity-80 transition">
          + Add User
        </button>
      </div>

      {/* Search + filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input type="text" placeholder="Search name or email…"
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#161616] border border-white/8 pl-9 pr-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-white/30 transition"
          />
        </div>
        <div className="relative">
          <select value={tierF} onChange={e => setTierF(e.target.value)}
            className="appearance-none bg-[#161616] border border-white/8 pl-4 pr-10 py-2.5 text-sm text-white/60 focus:outline-none"
            style={{ backgroundColor: '#161616' }}>
            <option value="">All Tiers</option>
            <option value="bronze">Bronze</option>
            <option value="silver">Silver</option>
            <option value="gold">Gold</option>
          </select>
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
        </div>
        <div className="relative">
          <select value={roleF} onChange={e => setRoleF(e.target.value)}
            className="appearance-none bg-[#161616] border border-white/8 pl-4 pr-10 py-2.5 text-sm text-white/60 focus:outline-none"
            style={{ backgroundColor: '#161616' }}>
            <option value="">All Roles</option>
            <option value="client">Client</option>
            <option value="admin">Admin</option>
          </select>
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
        </div>
        {(search || tierF || roleF) && (
          <button onClick={() => { setSearch(''); setTierF(''); setRoleF('') }}
            className="text-xs text-white/30 hover:text-white/60 tracking-widest uppercase transition">Clear</button>
        )}
      </div>

      {loading ? (
        <div className="py-24 text-center text-white/20 text-xs tracking-widest uppercase">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="py-24 text-center text-white/15 text-xs tracking-widest uppercase">No users found</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8">
                {['Name', 'Email', 'Role', 'Tier', 'Orders', 'Joined', ''].map(h => (
                  <th key={h} className="text-left text-xs text-white/30 tracking-[0.15em] uppercase pb-3 pr-4 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(user => (
                <tr key={user._id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                  <td className="py-3 pr-4 text-white/80">{user.name}</td>
                  <td className="py-3 pr-4 text-white/40 text-xs">{user.email}</td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs tracking-widest uppercase ${user.role === 'admin' ? 'text-white/60' : 'text-white/25'}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-3 pr-4"><TierBadge tier={user.discountTier} /></td>
                  <td className="py-3 pr-4 text-white/40 text-xs">{user.orderCount}</td>
                  <td className="py-3 pr-4 text-white/30 text-xs">{formatDate(user.createdAt)}</td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      {user.apiKey && (
                        <button onClick={() => copyApiKey(user)}
                          className="text-xs text-white/30 hover:text-white/70 tracking-widest uppercase transition-colors">
                          {copied === user._id ? 'Copied!' : 'API Key'}
                        </button>
                      )}
                      <button onClick={() => openEdit(user)}
                        className="text-xs text-white/40 hover:text-white tracking-widest uppercase transition-colors">
                        Edit
                      </button>
                      <button onClick={() => setDeleteId(user._id)}
                        className="text-xs text-red-400/50 hover:text-red-400 tracking-widest uppercase transition-colors">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#1a1a1a] border border-white/10 w-full max-w-md">
            <div className="px-8 pt-8 pb-4 border-b border-white/8 flex items-center justify-between">
              <h2 className="text-lg font-black uppercase tracking-tight">
                {modal === 'add' ? 'Add User' : 'Edit User'}
              </h2>
              <button onClick={() => setModal(null)} className="text-white/30 hover:text-white transition-colors">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="p-8 flex flex-col gap-4">
              <div>
                <label className={labelCls}>Full Name *</label>
                <input className={inputCls} value={form.name}
                  onChange={e => f('name', e.target.value)} placeholder="John Doe" />
              </div>
              <div>
                <label className={labelCls}>Email *</label>
                <input type="email" className={inputCls} value={form.email}
                  onChange={e => f('email', e.target.value)} placeholder="john@example.com" />
              </div>
              <div>
                <label className={labelCls}>{modal === 'edit' ? 'New Password (leave blank to keep)' : 'Password *'}</label>
                <input type="password" className={inputCls} value={form.password}
                  onChange={e => f('password', e.target.value)} placeholder="••••••••" />
              </div>
              <div>
                <label className={labelCls}>Role</label>
                <div className="flex gap-2">
                  {['client', 'admin'].map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => f('role', r)}
                      className={`px-4 py-2 text-xs tracking-widest uppercase border transition-colors capitalize ${form.role === r ? 'border-white/40 text-white' : 'border-white/10 text-white/30 hover:border-white/20'}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              {form.role !== 'admin' && <div>
                <label className={labelCls}>Membership Tier</label>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => f('discountTier', '')}
                    className={`px-4 py-2 text-xs tracking-widest uppercase border transition-colors ${!form.discountTier ? 'border-white/40 text-white' : 'border-white/10 text-white/30 hover:border-white/20'}`}
                  >None</button>
                  {TIERS.map(tier => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => f('discountTier', tier)}
                      className={`px-4 py-2 text-xs tracking-widest uppercase border transition-colors capitalize ${form.discountTier === tier ? 'border-white/40' : 'border-white/10 hover:border-white/20'}`}
                      style={form.discountTier === tier ? { color: TIER_COLORS[tier] } : { color: 'rgba(255,255,255,0.3)' }}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>}
            </div>

            {error && <p className="px-8 pb-4 text-red-400/70 text-xs">{error}</p>}

            <div className="px-8 pb-8 flex gap-3 justify-end">
              <button onClick={() => setModal(null)}
                className="px-5 py-2.5 text-xs tracking-widest uppercase text-white/40 hover:text-white/70 transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-6 py-2.5 bg-white text-black text-xs font-black tracking-[0.15em] uppercase hover:opacity-80 transition disabled:opacity-40">
                {saving ? 'Saving…' : modal === 'add' ? 'Add User' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirm ── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#1a1a1a] border border-white/10 p-8 max-w-sm w-full text-center">
            <p className="text-white/70 text-sm mb-6 leading-relaxed">
              Delete this user permanently? This cannot be undone.
            </p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setDeleteId(null)}
                className="px-5 py-2.5 text-xs tracking-widest uppercase text-white/40 hover:text-white/70 transition-colors">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteId)}
                className="px-6 py-2.5 bg-red-500/80 text-white text-xs font-black tracking-[0.15em] uppercase hover:bg-red-500 transition">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

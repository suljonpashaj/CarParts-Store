import { useEffect, useState, useMemo } from 'react'

const BRANDS     = ['porsche', 'mercedes', 'bmw', 'audi', 'volkswagen']
const CATEGORIES = ['Brakes', 'Filters', 'Electrical', 'Engine', 'Suspension', 'Transmission']

const EMPTY_FORM = { code: '', name: '', brand: '', category: '', price: '', stock: '',
                     manufacturer: '', weightKg: '', description: '', isActive: true, imageUrl: '' }

const inputCls = 'w-full bg-[#111] border border-white/10 rounded px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40 transition'
const labelCls = 'text-white/40 text-xs uppercase tracking-wider block mb-1.5'

function StockBadge({ stock }) {
  if (stock === 0)    return <span className="text-xs text-red-400/70">Out of stock</span>
  if (stock <= 5)     return <span className="text-xs text-yellow-400/70">{stock} left</span>
  return <span className="text-xs text-white/40">{stock}</span>
}

export default function AdminParts() {
  const token = localStorage.getItem('token')
  const [parts, setParts]     = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [brandF, setBrandF]   = useState('')
  const [catF, setCatF]       = useState('')
  const [modal, setModal]     = useState(null)  // null | 'add' | 'edit'
  const [form, setForm]       = useState(EMPTY_FORM)
  const [saving, setSaving]     = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError]       = useState('')
  const [deleteId, setDeleteId] = useState(null)

  const load = () => {
    setLoading(true)
    fetch('/api/admin/parts', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setParts(d.parts || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const filtered = useMemo(() => {
    return parts.filter(p => {
      if (brandF && p.brand !== brandF) return false
      if (catF && p.category !== catF) return false
      if (search) {
        const q = search.toLowerCase()
        return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) ||
               (p.manufacturer || '').toLowerCase().includes(q)
      }
      return true
    })
  }, [parts, search, brandF, catF])

  const openAdd  = () => { setForm(EMPTY_FORM); setError(''); setModal('add') }
  const openEdit = part => {
    setForm({
      code: part.code, name: part.name, brand: part.brand, category: part.category,
      price: part.price, stock: part.stock, manufacturer: part.manufacturer || '',
      weightKg: part.weightKg || '', description: part.description || '',
      isActive: part.isActive, imageUrl: part.imageUrl || '',
      _id: part._id,
    })
    setError('')
    setModal('edit')
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    const formData = new FormData()
    formData.append('image', file)
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })
      const data = await res.json()
      if (res.ok) f('imageUrl', data.url)
      else setError('Image upload failed: ' + data.message)
    } catch { setError('Image upload failed.') }
    setUploading(false)
  }

  const handleSave = async () => {
    if (!form.name || !form.brand || !form.category || form.price === '' || form.stock === '') {
      setError('Please fill in all required fields.'); return
    }
    setSaving(true); setError('')
    try {
      const body = { ...form, price: Number(form.price), stock: Number(form.stock),
                     weightKg: Number(form.weightKg) || 1, imageUrl: form.imageUrl || '' }
      const url    = modal === 'add' ? '/api/admin/parts' : `/api/admin/parts/${form._id}`
      const method = modal === 'add' ? 'POST' : 'PUT'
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

  const handleDelete = async (id) => {
    try {
      await fetch(`/api/admin/parts/${id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      })
      setDeleteId(null)
      load()
    } catch {}
  }

  const f = (key, val) => setForm(p => ({ ...p, [key]: val }))

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tight">Parts</h1>
          <p className="text-white/30 text-sm mt-1">{parts.length} parts total</p>
        </div>
        <button
          onClick={openAdd}
          className="px-5 py-2.5 bg-white text-black text-xs font-black tracking-[0.15em] uppercase hover:opacity-80 transition"
        >
          + Add Part
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text" placeholder="Search name, code, manufacturer…"
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#161616] border border-white/8 pl-9 pr-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-white/30 transition"
          />
        </div>
        <div className="relative">
          <select value={brandF} onChange={e => setBrandF(e.target.value)}
            className="appearance-none bg-[#161616] border border-white/8 pl-4 pr-10 py-2.5 text-sm text-white/60 focus:outline-none"
            style={{ backgroundColor: '#161616' }}>
            <option value="">All Brands</option>
            {BRANDS.map(b => <option key={b} value={b}>{b.charAt(0).toUpperCase() + b.slice(1)}</option>)}
          </select>
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
        </div>
        <div className="relative">
          <select value={catF} onChange={e => setCatF(e.target.value)}
            className="appearance-none bg-[#161616] border border-white/8 pl-4 pr-10 py-2.5 text-sm text-white/60 focus:outline-none"
            style={{ backgroundColor: '#161616' }}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
        </div>
        {(search || brandF || catF) && (
          <button onClick={() => { setSearch(''); setBrandF(''); setCatF('') }}
            className="text-xs text-white/30 hover:text-white/60 tracking-widest uppercase transition">
            Clear
          </button>
        )}
      </div>

      {/* Count */}
      {(search || brandF || catF) && (
        <p className="text-white/25 text-xs tracking-wide mb-4">{filtered.length} results</p>
      )}

      {/* Table */}
      {loading ? (
        <div className="py-24 text-center text-white/20 text-xs tracking-widest uppercase">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="py-24 text-center text-white/15 text-xs tracking-widest uppercase">No parts found</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8">
                {['Code', 'Name', 'Brand', 'Category', 'Price', 'Stock', 'Status', ''].map(h => (
                  <th key={h} className="text-left text-xs text-white/30 tracking-[0.15em] uppercase pb-3 pr-4 font-normal whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(part => (
                <tr key={part._id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                  <td className="py-3 pr-4 font-mono text-xs text-white/30">{part.code}</td>
                  <td className="py-3 pr-4 text-white/80 max-w-[200px] truncate">{part.name}</td>
                  <td className="py-3 pr-4 text-white/40 text-xs capitalize">{part.brand}</td>
                  <td className="py-3 pr-4 text-white/40 text-xs">{part.category}</td>
                  <td className="py-3 pr-4 text-white/70 font-medium">€{part.price.toFixed(2)}</td>
                  <td className="py-3 pr-4"><StockBadge stock={part.stock} /></td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs tracking-widest uppercase ${part.isActive ? 'text-white/30' : 'text-red-400/50'}`}>
                      {part.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(part)}
                        className="text-xs text-white/40 hover:text-white tracking-widest uppercase transition-colors">
                        Edit
                      </button>
                      <button onClick={() => setDeleteId(part._id)}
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
          <div className="bg-[#1a1a1a] border border-white/10 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-8 pt-8 pb-4 border-b border-white/8 flex items-center justify-between">
              <h2 className="text-lg font-black uppercase tracking-tight">
                {modal === 'add' ? 'Add Part' : 'Edit Part'}
              </h2>
              <button onClick={() => setModal(null)} className="text-white/30 hover:text-white transition-colors">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="p-8 grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Code *</label>
                <input className={inputCls} value={form.code} readOnly={modal === 'edit'}
                  onChange={e => f('code', e.target.value)} placeholder="POR-001" />
              </div>
              <div>
                <label className={labelCls}>Name *</label>
                <input className={inputCls} value={form.name}
                  onChange={e => f('name', e.target.value)} placeholder="Front Brake Pad Set" />
              </div>
              <div>
                <label className={labelCls}>Brand *</label>
                <select className={inputCls} value={form.brand} onChange={e => f('brand', e.target.value)}
                  style={{ backgroundColor: '#111' }}>
                  <option value="">Select brand</option>
                  {BRANDS.map(b => <option key={b} value={b} className="capitalize">{b.charAt(0).toUpperCase() + b.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Category *</label>
                <select className={inputCls} value={form.category} onChange={e => f('category', e.target.value)}
                  style={{ backgroundColor: '#111' }}>
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Price (€) *</label>
                <input className={inputCls} type="number" min="0" step="0.01" value={form.price}
                  onChange={e => f('price', e.target.value)} placeholder="99.99" />
              </div>
              <div>
                <label className={labelCls}>Stock *</label>
                <input className={inputCls} type="number" min="0" value={form.stock}
                  onChange={e => f('stock', e.target.value)} placeholder="0" />
              </div>
              <div>
                <label className={labelCls}>Manufacturer</label>
                <input className={inputCls} value={form.manufacturer}
                  onChange={e => f('manufacturer', e.target.value)} placeholder="Brembo" />
              </div>
              <div>
                <label className={labelCls}>Weight (kg)</label>
                <input className={inputCls} type="number" min="0" step="0.1" value={form.weightKg}
                  onChange={e => f('weightKg', e.target.value)} placeholder="1.2" />
              </div>
              <div className="col-span-2">
                <label className={labelCls}>Description</label>
                <textarea className={inputCls + ' resize-none'} rows={3} value={form.description}
                  onChange={e => f('description', e.target.value)} placeholder="Optional description…" />
              </div>

              <div className="col-span-2">
                <label className={labelCls}>Part Image</label>
                <div className="flex items-start gap-4">
                  {form.imageUrl && (
                    <div className="w-20 h-20 bg-[#111] shrink-0 overflow-hidden">
                      <img src={form.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1">
                    <label className={`flex items-center gap-3 px-4 py-3 border border-white/10 cursor-pointer hover:border-white/30 transition-colors ${uploading ? 'opacity-40 pointer-events-none' : ''}`}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5">
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                        <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                      </svg>
                      <span className="text-xs text-white/40 tracking-wide">
                        {uploading ? 'Uploading…' : form.imageUrl ? 'Replace image' : 'Upload image'}
                      </span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                    {form.imageUrl && (
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-white/20 text-xs truncate flex-1">{form.imageUrl}</p>
                        <button type="button" onClick={() => f('imageUrl', '')}
                          className="text-white/20 hover:text-white/50 text-xs ml-3 shrink-0 transition-colors">
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {modal === 'edit' && (
                <div className="col-span-2 flex items-center gap-3">
                  <label className={labelCls + ' mb-0'}>Active</label>
                  <button
                    type="button"
                    onClick={() => f('isActive', !form.isActive)}
                    className={`w-10 h-5 rounded-full transition-colors relative ${form.isActive ? 'bg-white/40' : 'bg-white/10'}`}
                  >
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${form.isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                  <span className="text-xs text-white/30">{form.isActive ? 'Visible in store' : 'Hidden from store'}</span>
                </div>
              )}
            </div>

            {error && <p className="px-8 pb-4 text-red-400/70 text-xs">{error}</p>}

            <div className="px-8 pb-8 flex gap-3 justify-end">
              <button onClick={() => setModal(null)}
                className="px-5 py-2.5 text-xs tracking-widest uppercase text-white/40 hover:text-white/70 transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-6 py-2.5 bg-white text-black text-xs font-black tracking-[0.15em] uppercase hover:opacity-80 transition disabled:opacity-40">
                {saving ? 'Saving…' : 'Save Part'}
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
              Delete this part permanently? This cannot be undone.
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

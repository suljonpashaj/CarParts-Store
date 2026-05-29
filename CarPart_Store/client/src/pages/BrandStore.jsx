import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'

const brandConfig = {
  porsche:    { name: 'Porsche',    logo: '/logo-porsche.png',    bg: '/bg-porsche.jpg' },
  mercedes:   { name: 'Mercedes',   logo: '/logo-mercedes.png',   bg: '/bg-mercedes.jpg' },
  bmw:        { name: 'BMW',        logo: '/logo-bmw.png',        bg: '/bg-bmw.jpg' },
  audi:       { name: 'Audi',       logo: '/logo-audi.png',       bg: '/bg-audi.jpg' },
  volkswagen: { name: 'Volkswagen', logo: '/logo-volkswagen.png', bg: '/bg-volkswagen.jpg' },
}

const DISCOUNT_RATES = { bronze: 5, silver: 10, gold: 15 }

export default function BrandStore() {
  const { brand } = useParams()
  const navigate = useNavigate()
  const { addToCart, itemCount, handleLogout } = useCart()

  const config = brandConfig[brand]
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const discountRate = user?.discountTier ? DISCOUNT_RATES[user.discountTier] : 0

  const [parts, setParts] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [added, setAdded] = useState({})

  useEffect(() => {
    if (!config) return
    fetch(`/api/parts?brand=${brand}`)
      .then(r => r.json())
      .then(data => { setParts(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [brand])

  const categories = ['All', ...new Set(parts.map(p => p.category))]

  // Assign each part a 1-5 index within its category so same-category parts get different images
  const partImageIndex = useMemo(() => {
    const catCount = {}
    const map = {}
    parts.forEach(part => {
      catCount[part.category] = (catCount[part.category] || 0) + 1
      map[part._id] = catCount[part.category]
    })
    return map
  }, [parts])

  const filtered = useMemo(() => {
    let result = activeCategory === 'All' ? parts : parts.filter(p => p.category === activeCategory)
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q)
      )
    }
    return result
  }, [parts, activeCategory, search])

  const finalPrice = (price) => discountRate > 0 ? price * (1 - discountRate / 100) : price

  const handleAddToCart = (part) => {
    addToCart(part, finalPrice(part.price), partImageIndex[part._id])
    setAdded(prev => ({ ...prev, [part._id]: true }))
    setTimeout(() => setAdded(prev => ({ ...prev, [part._id]: false })), 1500)
  }

  if (!config) return (
    <div className="min-h-screen bg-[#111] flex items-center justify-center">
      <p className="text-white/30 text-sm">Brand not found</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#111] text-white">

      {/* ── Header ── */}
      <div className="sticky top-0 z-30 bg-[#111]/95 backdrop-blur-sm border-b border-white/8">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center gap-6">

          <div className="flex items-center gap-4 shrink-0">
            <button onClick={() => navigate('/brands')} className="text-white/40 hover:text-white transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <span className="text-white font-black text-lg tracking-[0.25em] uppercase">CarParts</span>
          </div>

          {/* Search */}
          <div className="flex-1 max-w-xs mx-auto">
            <div className="relative">
              <svg className="absolute left-0 top-1/2 -translate-y-1/2 text-white/25" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-transparent border-b border-white/10 pb-1 pl-5 text-sm text-white/70 placeholder-white/25 focus:outline-none focus:border-white/30 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            {user && discountRate > 0 && (
              <span className="text-xs tracking-widest uppercase hidden md:block text-white/50">
                {discountRate}% off
              </span>
            )}
            <button onClick={() => navigate('/cart')} className="relative text-white/50 hover:text-white transition-colors">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full text-xs font-bold flex items-center justify-center bg-white text-black">
                  {itemCount}
                </span>
              )}
            </button>
            {user ? (
              <button
                onClick={() => { handleLogout(); localStorage.clear(); navigate('/') }}
                className="text-white/30 hover:text-white/70 text-xs tracking-widest uppercase transition-colors"
              >
                Sign out
              </button>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="text-white/30 hover:text-white/70 text-xs tracking-widest uppercase transition-colors"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Hero ── */}
      <div className="relative h-[340px] overflow-hidden bg-black">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${config.bg})`, filter: 'brightness(0.4)' }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-transparent to-transparent" />
        <div className="relative h-full max-w-7xl mx-auto px-8 flex flex-col justify-end pb-12">
          <p className="text-xs tracking-[0.35em] uppercase mb-3 font-light text-white/40">
            Genuine Parts
          </p>
          <h1 className="text-6xl font-black uppercase tracking-tight leading-none text-white">
            {config.name}
          </h1>
          {discountRate > 0 && (
            <p className="mt-4 text-sm font-medium text-white/60">
              Member pricing active — {discountRate}% off all parts
            </p>
          )}
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="sticky top-14 z-20 bg-[#111] border-b border-white/8">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-0 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
            {categories.map(cat => {
              const isActive = activeCategory === cat
              const count = cat === 'All' ? parts.length : parts.filter(p => p.category === cat).length
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className="relative px-5 py-4 text-xs whitespace-nowrap shrink-0 transition-colors duration-150"
                  style={{
                    color: isActive ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.3)',
                    letterSpacing: '0.12em',
                  }}
                >
                  {cat}&nbsp;<span style={{ opacity: 0.4 }}>{count}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-4 right-4 h-px block bg-white" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="max-w-7xl mx-auto px-6 py-10">

        {search && (
          <div className="flex items-center justify-between mb-6">
            <p className="text-white/30 text-sm">
              {filtered.length} results for &ldquo;{search}&rdquo;
            </p>
            <button onClick={() => setSearch('')} className="text-white/30 hover:text-white text-xs transition-colors underline">
              Clear
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="w-full aspect-square bg-white/5 mb-3" />
                <div className="h-2.5 bg-white/5 rounded w-1/4 mb-2" />
                <div className="h-3 bg-white/5 rounded w-3/4 mb-1.5" />
                <div className="h-2.5 bg-white/5 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-28">
            <p className="text-white/20 text-sm tracking-widest uppercase">No results found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10">
            {filtered.map(part => {
              const isAdded = added[part._id]
              const isOutOfStock = part.stock === 0
              const isLowStock = part.stock > 0 && part.stock <= 5

              return (
                <div
                  key={part._id}
                  className="group cursor-pointer"
                  onClick={() => navigate(`/store/${brand}/${part._id}`, { state: { imageIndex: partImageIndex[part._id] } })}
                >

                  {/* Image block */}
                  <div className="relative w-full aspect-square bg-[#1a1a1a] mb-3 overflow-hidden">
                    <img
                      src={part.imageUrl || `/parts/${part.category.toLowerCase()}-${partImageIndex[part._id] || 1}.jpg`}
                      alt={part.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Sold Out</span>
                      </div>
                    )}

                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      {discountRate > 0 && !isOutOfStock && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-sm bg-white text-black">
                          -{discountRate}%
                        </span>
                      )}
                      {isLowStock && (
                        <span className="text-xs px-2 py-0.5 rounded-sm bg-black/60 text-white/70 backdrop-blur-sm">
                          {part.stock} left
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Text */}
                  <div>
                    <p className="text-xs text-white/35 tracking-[0.1em] uppercase mb-1">{part.category}</p>
                    <p className="text-sm text-white/85 leading-snug mb-0.5">{part.name}</p>
                    <p className="text-xs text-white/30 mb-3">{part.manufacturer}</p>

                    <div className="flex items-center justify-between gap-2">
                      <div>
                        {discountRate > 0 ? (
                          <div className="flex items-baseline gap-2">
                            <span className="text-sm font-semibold text-white">
                              €{finalPrice(part.price).toFixed(2)}
                            </span>
                            <span className="text-xs text-white/25 line-through">€{part.price.toFixed(2)}</span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-white/80">€{part.price.toFixed(2)}</span>
                        )}
                      </div>

                      <button
                        onClick={(e) => { e.stopPropagation(); handleAddToCart(part) }}
                        disabled={isOutOfStock}
                        className="text-xs tracking-widest uppercase font-medium transition-all duration-200 disabled:opacity-20 disabled:cursor-not-allowed shrink-0"
                        style={{ color: isAdded ? '#4ade80' : 'rgba(255,255,255,0.5)' }}
                      >
                        {isAdded ? '✓ Added' : '+ Cart'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="border-t border-white/5 mt-10">
        <div className="max-w-7xl mx-auto px-6 py-8 flex items-center justify-between">
          <span className="text-white/15 text-xs tracking-widest uppercase">{config.name} Parts Store</span>
          <button onClick={() => navigate('/brands')} className="text-white/20 hover:text-white/50 text-xs tracking-widest uppercase transition-colors">
            All Brands ↗
          </button>
        </div>
      </div>

    </div>
  )
}

import { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'

const brandConfig = {
  porsche:    { name: 'Porsche',    logo: '/logo-porsche.png',    bg: '/bg-porsche.jpg' },
  mercedes:   { name: 'Mercedes',   logo: '/logo-mercedes.png',   bg: '/bg-mercedes.jpg' },
  bmw:        { name: 'BMW',        logo: '/logo-bmw.png',        bg: '/bg-bmw.jpg' },
  audi:       { name: 'Audi',       logo: '/logo-audi.png',       bg: '/bg-audi.jpg' },
  volkswagen: { name: 'Volkswagen', logo: '/logo-volkswagen.png', bg: '/bg-volkswagen.jpg' },
}

const DISCOUNT_RATES = { bronze: 5, silver: 10, gold: 15 }

export default function ProductPage() {
  const { brand, partId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { addToCart, itemCount, handleLogout } = useCart()

  const config = brandConfig[brand]
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const discountRate = user?.discountTier ? DISCOUNT_RATES[user.discountTier] : 0

  const imageIndex = location.state?.imageIndex || 1

  const [part, setPart] = useState(null)
  const [loading, setLoading] = useState(true)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    fetch(`/api/parts/${partId}`)
      .then(r => r.json())
      .then(data => { setPart(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [partId])

  const finalPrice = (price) => discountRate > 0 ? price * (1 - discountRate / 100) : price

  const handleAddToCart = () => {
    if (!part || part.stock === 0) return
    addToCart(part, finalPrice(part.price), imageIndex)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  if (!config) return null

  const imgSrc = part ? (part.imageUrl || `/parts/${part.category.toLowerCase()}-${imageIndex}.jpg`) : null

  return (
    <div className="min-h-screen bg-[#111] text-white">

      {/* ── Header ── */}
      <div className="sticky top-0 z-30 bg-[#111]/95 backdrop-blur-sm border-b border-white/8">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(`/store/${brand}`)}
              className="text-white/40 hover:text-white transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <span className="text-white font-black text-lg tracking-[0.25em] uppercase">CarParts</span>
          </div>
          <div className="flex items-center gap-5">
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
                onClick={() => navigate('/login', { state: { returnTo: `/store/${brand}/${partId}` } })}
                className="text-white/30 hover:text-white/70 text-xs tracking-widest uppercase transition-colors"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Breadcrumb ── */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center gap-2 text-xs text-white/25 tracking-wide">
          <button onClick={() => navigate('/brands')} className="hover:text-white/50 transition-colors">All Brands</button>
          <span>/</span>
          <button onClick={() => navigate(`/store/${brand}`)} className="hover:text-white/50 transition-colors capitalize">{config.name}</button>
          <span>/</span>
          <span className="text-white/40 truncate max-w-[200px]">{part?.name || '...'}</span>
        </div>
      </div>

      {loading ? (

        /* ── Skeleton ── */
        <div className="max-w-7xl mx-auto px-6 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
            <div className="aspect-square bg-white/5" />
            <div className="flex flex-col gap-4 pt-4">
              <div className="h-3 bg-white/5 rounded w-1/4" />
              <div className="h-8 bg-white/5 rounded w-3/4" />
              <div className="h-3 bg-white/5 rounded w-1/3" />
              <div className="h-6 bg-white/5 rounded w-1/4 mt-4" />
            </div>
          </div>
        </div>

      ) : !part ? (

        <div className="text-center py-32 text-white/20 text-sm tracking-widest uppercase">
          Part not found
        </div>

      ) : (

        /* ── Product layout ── */
        <div className="max-w-6xl mx-auto px-6 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14">

            {/* ── Left: Image ── */}
            <div className="lg:sticky lg:top-20 lg:self-start">
              <div className="w-full aspect-[4/3] bg-[#1a1a1a] overflow-hidden relative">
                <img
                  src={imgSrc}
                  alt={part.name}
                  className="w-full h-full object-cover"
                />
                {part.stock === 0 && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <span className="text-xs tracking-[0.3em] uppercase text-white/40">Out of Stock</span>
                  </div>
                )}
              </div>

              {/* Brand logo below image */}
              <div className="mt-3 flex items-center gap-2 opacity-25">
                <img src={config.logo} alt={config.name} className="h-4 object-contain" />
                <span className="text-xs tracking-[0.25em] uppercase font-light">{config.name} Genuine Parts</span>
              </div>
            </div>

            {/* ── Right: Info ── */}
            <div className="flex flex-col gap-4 pt-1">

              {/* Category + code + name + manufacturer — tight group */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-3">
                  <span className="text-xs tracking-[0.18em] uppercase text-white/30">{part.category}</span>
                  <span className="text-white/15">·</span>
                  <span className="text-xs tracking-widest text-white/20 font-mono">{part.code}</span>
                </div>
                <h1 className="text-xl font-black uppercase tracking-tight leading-snug">
                  {part.name}
                </h1>
                <p className="text-sm text-white/40 tracking-wide">
                  by {part.manufacturer}
                </p>
              </div>

              <div className="h-px bg-white/8" />

              {/* Price */}
              <div>
                {discountRate > 0 ? (
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-2xl font-black text-white">
                      €{finalPrice(part.price).toFixed(2)}
                    </span>
                    <span className="text-sm text-white/25 line-through">
                      €{part.price.toFixed(2)}
                    </span>
                    <span className="text-xs text-white/50 bg-white/8 px-2 py-0.5 rounded-sm">
                      -{discountRate}%
                    </span>
                  </div>
                ) : (
                  <span className="text-2xl font-black text-white">
                    €{part.price.toFixed(2)}
                  </span>
                )}
                {!user && (
                  <p className="text-xs text-white/25 mt-1 tracking-wide">
                    <button
                      onClick={() => navigate('/login', { state: { returnTo: `/store/${brand}/${partId}` } })}
                      className="underline hover:text-white/50 transition-colors"
                    >
                      Sign in
                    </button>
                    {' '}for member pricing
                  </p>
                )}
              </div>

              {/* Stock status */}
              <div className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: part.stock === 0 ? '#ef4444' : part.stock <= 5 ? '#eab308' : '#22c55e'
                  }}
                />
                <span className="text-sm text-white/50">
                  {part.stock === 0
                    ? 'Out of stock'
                    : part.stock <= 5
                    ? `Only ${part.stock} remaining`
                    : `In stock (${part.stock} available)`}
                </span>
              </div>

              {/* Add to cart */}
              <button
                onClick={handleAddToCart}
                disabled={part.stock === 0}
                className="w-full py-3 text-xs font-black tracking-[0.2em] uppercase transition-all duration-300 disabled:opacity-20 disabled:cursor-not-allowed"
                style={added
                  ? { backgroundColor: '#22c55e', color: '#000' }
                  : { backgroundColor: '#fff', color: '#000' }
                }
              >
                {added ? '✓ Added to Cart' : part.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>

              <div className="h-px bg-white/8" />

              {/* Specs */}
              <div className="flex flex-col gap-0">
                <h3 className="text-xs tracking-[0.25em] uppercase text-white/30 mb-3">Specifications</h3>
                {[
                  { label: 'Part Code', value: part.code },
                  { label: 'Manufacturer', value: part.manufacturer },
                  { label: 'Category', value: part.category },
                  { label: 'Brand Compatibility', value: config.name },
                  { label: 'Weight', value: `${part.weightKg} kg` },
                  { label: 'Stock', value: part.stock === 0 ? 'Unavailable' : `${part.stock} units` },
                ].map(spec => (
                  <div key={spec.label} className="flex justify-between py-3 border-b border-white/5">
                    <span className="text-xs text-white/30 tracking-wide">{spec.label}</span>
                    <span className="text-xs text-white/60 font-medium">{spec.value}</span>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  )
}

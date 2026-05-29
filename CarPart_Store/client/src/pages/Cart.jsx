import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'

export default function Cart() {
  const navigate = useNavigate()
  const { cart, removeFromCart, updateQuantity, clearCart, total, itemCount, handleLogout } = useCart()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const hasDiscount = cart.some(i => i.unitPrice < i.originalPrice)
  const originalTotal = cart.reduce((sum, i) => sum + i.originalPrice * i.quantity, 0)

  return (
    <div className="min-h-screen bg-[#111] text-white">

      {/* Header */}
      <div className="sticky top-0 z-30 bg-[#111]/95 backdrop-blur-sm border-b border-white/8">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="text-white/40 hover:text-white transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <span className="text-white font-black text-lg tracking-[0.25em] uppercase">CarParts</span>
          </div>
          <div className="flex items-center gap-5">
            {user && (
              <button
                onClick={() => navigate('/orders')}
                className="text-white/30 hover:text-white/70 text-xs tracking-widest uppercase transition-colors"
              >
                My Orders
              </button>
            )}
            {user ? (
              <button
                onClick={() => { handleLogout(); localStorage.clear(); navigate('/') }}
                className="text-white/30 hover:text-white/70 text-xs tracking-widest uppercase transition-colors"
              >
                Sign out
              </button>
            ) : (
              <button
                onClick={() => navigate('/login', { state: { returnTo: '/cart' } })}
                className="text-white/30 hover:text-white/70 text-xs tracking-widest uppercase transition-colors"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">

        {/* Page title */}
        <div className="mb-10">
          <h1 className="text-4xl font-black uppercase tracking-tight">Cart</h1>
          <p className="text-white/30 text-sm mt-1 tracking-wide">
            {itemCount === 0 ? 'No items' : `${itemCount} item${itemCount !== 1 ? 's' : ''}`}
          </p>
        </div>

        {cart.length === 0 ? (

          /* ── Empty state ── */
          <div className="flex flex-col items-center justify-center py-32 gap-6">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 01-8 0" />
            </svg>
            <p className="text-white/20 text-sm tracking-[0.25em] uppercase">Your cart is empty</p>
            <button
              onClick={() => navigate(-1)}
              className="text-xs tracking-widest uppercase text-white/40 hover:text-white border-b border-white/20 hover:border-white/50 pb-0.5 transition-colors"
            >
              Continue Shopping
            </button>
          </div>

        ) : (

          /* ── Cart layout ── */
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-16">

            {/* ── Items list ── */}
            <div>
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/8">
                <span className="text-xs tracking-[0.2em] uppercase text-white/30">Product</span>
                <div className="flex items-center gap-12 text-xs tracking-[0.2em] uppercase text-white/30">
                  <span>Qty</span>
                  <span>Total</span>
                </div>
              </div>

              <div className="flex flex-col gap-0">
                {cart.map((item, idx) => {
                  const imgSrc = item.imageUrl
                    || (item.category ? `/parts/${item.category.toLowerCase()}-${item.imageIndex || 1}.jpg` : null)
                  const lineTotal = item.unitPrice * item.quantity
                  const lineOriginal = item.originalPrice * item.quantity
                  const discounted = item.unitPrice < item.originalPrice

                  return (
                    <div
                      key={item.partId}
                      className="flex items-center gap-6 py-6 border-b border-white/5"
                    >
                      {/* Image */}
                      <div className="w-20 h-20 bg-[#1a1a1a] shrink-0 overflow-hidden">
                        {imgSrc ? (
                          <img src={imgSrc} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-white/30 tracking-[0.12em] uppercase mb-1">
                          {item.brand} · {item.category}
                        </p>
                        <p className="text-sm text-white/85 font-medium leading-snug truncate">{item.name}</p>
                        {discounted && (
                          <p className="text-xs text-white/25 line-through mt-0.5">
                            €{item.originalPrice.toFixed(2)} each
                          </p>
                        )}
                        <p className="text-xs text-white/40 mt-0.5">€{item.unitPrice.toFixed(2)} each</p>
                      </div>

                      {/* Qty controls */}
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          onClick={() => updateQuantity(item.partId, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-white/40 hover:text-white border border-white/10 hover:border-white/30 transition-colors text-sm"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm text-white/80">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.partId, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-white/40 hover:text-white border border-white/10 hover:border-white/30 transition-colors text-sm"
                        >
                          +
                        </button>
                      </div>

                      {/* Line total */}
                      <div className="w-20 text-right shrink-0">
                        <p className="text-sm font-semibold text-white/85">€{lineTotal.toFixed(2)}</p>
                        {discounted && (
                          <p className="text-xs text-white/20 line-through">€{lineOriginal.toFixed(2)}</p>
                        )}
                      </div>

                      {/* Remove */}
                      <button
                        onClick={() => removeFromCart(item.partId)}
                        className="text-white/20 hover:text-white/60 transition-colors shrink-0 ml-2"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  )
                })}
              </div>

              {/* Clear cart */}
              <div className="mt-6 flex justify-end">
                <button
                  onClick={clearCart}
                  className="text-xs tracking-widest uppercase text-white/20 hover:text-white/50 transition-colors"
                >
                  Clear cart
                </button>
              </div>
            </div>

            {/* ── Order summary ── */}
            <div className="lg:pt-10">
              <div className="bg-[#161616] border border-white/8 p-8">

                <h2 className="text-xs tracking-[0.25em] uppercase text-white/40 mb-6">Order Summary</h2>

                {/* Per-item breakdown */}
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

                {/* Totals */}
                <div className="flex flex-col gap-3 mb-8">
                  {hasDiscount && (
                    <div className="flex justify-between text-xs text-white/30">
                      <span className="tracking-wide">Original subtotal</span>
                      <span className="line-through">€{originalTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {hasDiscount && (
                    <div className="flex justify-between text-xs text-green-400/70">
                      <span className="tracking-wide">Member discount</span>
                      <span>−€{(originalTotal - total).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-white/30 pb-4 border-b border-white/8">
                    <span className="tracking-wide">Shipping</span>
                    <span>Calculated at checkout</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-1">
                    <span className="text-sm tracking-widest uppercase text-white/60">Total</span>
                    <span className="text-2xl font-black text-white">€{total.toFixed(2)}</span>
                  </div>
                </div>

                {/* CTA */}
                <button
                  onClick={() => navigate('/checkout')}
                  className="w-full py-4 bg-white text-black text-xs font-black tracking-[0.2em] uppercase transition-opacity hover:opacity-80"
                >
                  Proceed to Checkout
                </button>

                <button
                  onClick={() => navigate(-1)}
                  className="w-full mt-3 py-3 text-xs tracking-widest uppercase text-white/30 hover:text-white/60 transition-colors"
                >
                  Continue Shopping
                </button>

                {!user && (
                  <p className="text-center text-xs text-white/20 mt-4 tracking-wide">
                    <button onClick={() => navigate('/login', { state: { returnTo: '/cart' } })} className="underline hover:text-white/40 transition-colors">
                      Sign in
                    </button>
                    {' '}for member discount
                  </p>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  )
}

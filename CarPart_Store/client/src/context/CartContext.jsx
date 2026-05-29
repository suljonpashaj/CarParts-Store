import { createContext, useContext, useState, useEffect, useRef } from 'react'

const DISCOUNT_RATES = { bronze: 5, silver: 10, gold: 15 }

const CartContext = createContext()

export function CartProvider({ children }) {
  const [cart, setCart] = useState([])
  const [cartLoaded, setCartLoaded] = useState(false)
  const skipNextSync = useRef(true)

  const getAuth = () => ({
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    token: localStorage.getItem('token'),
  })

  // Load cart on app start
  useEffect(() => {
    const { user, token } = getAuth()
    if (user && token) {
      fetch('/api/cart', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => {
          skipNextSync.current = true
          setCart(data.cart || [])
        })
        .catch(() => {})
        .finally(() => setCartLoaded(true))
    } else {
      // Guest: session-only storage (cleared when browser tab closes)
      try {
        const saved = JSON.parse(sessionStorage.getItem('cart') || '[]')
        skipNextSync.current = true
        setCart(saved)
      } catch {}
      setCartLoaded(true)
    }
  }, [])

  // Sync cart on every change
  useEffect(() => {
    if (skipNextSync.current) {
      skipNextSync.current = false
      return
    }
    const { user, token } = getAuth()
    if (user && token) {
      fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ cart }),
      }).catch(() => {})
    } else {
      sessionStorage.setItem('cart', JSON.stringify(cart))
    }
  }, [cart])

  // Called right after login — merge guest cart into server cart, recalculate prices
  const handleLogin = async () => {
    const { user, token } = getAuth()
    const discountRate = user?.discountTier ? DISCOUNT_RATES[user.discountTier] : 0

    // Snapshot guest cart before clearing session
    const guestItems = [...cart]
    sessionStorage.removeItem('cart')

    try {
      const res = await fetch('/api/cart', { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      let merged = [...(data.cart || [])]

      // Merge guest items in: add missing ones, bump qty for duplicates
      // Also recalculate unit prices with the user's discount
      guestItems.forEach(guestItem => {
        const existingIdx = merged.findIndex(i => i.partId === guestItem.partId)
        const discountedPrice = discountRate > 0
          ? guestItem.originalPrice * (1 - discountRate / 100)
          : guestItem.originalPrice
        if (existingIdx >= 0) {
          merged[existingIdx] = {
            ...merged[existingIdx],
            quantity: merged[existingIdx].quantity + guestItem.quantity,
            unitPrice: discountedPrice,
          }
        } else {
          merged.push({ ...guestItem, unitPrice: discountedPrice })
        }
      })

      // Recalculate prices for any server items that were already there
      merged = merged.map(item => ({
        ...item,
        unitPrice: discountRate > 0
          ? item.originalPrice * (1 - discountRate / 100)
          : item.originalPrice,
      }))

      skipNextSync.current = true
      setCart(merged)

      // Persist merged cart to server immediately
      await fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ cart: merged }),
      }).catch(() => {})
    } catch {
      skipNextSync.current = true
      setCart(guestItems)
    }
  }

  // Called on sign out — wipe cart completely
  const handleLogout = () => {
    skipNextSync.current = true
    setCart([])
    sessionStorage.removeItem('cart')
  }

  const addToCart = (part, finalPrice, imageIndex) => {
    setCart(prev => {
      const existing = prev.find(i => i.partId === part._id)
      if (existing) return prev.map(i => i.partId === part._id ? { ...i, quantity: i.quantity + 1 } : i)
      return [...prev, {
        partId: part._id,
        name: part.name,
        brand: part.brand,
        category: part.category,
        imageIndex: imageIndex || 1,
        imageUrl: part.imageUrl || null,
        quantity: 1,
        unitPrice: finalPrice,
        originalPrice: part.price,
      }]
    })
  }

  const removeFromCart = (partId) => setCart(prev => prev.filter(i => i.partId !== partId))

  const updateQuantity = (partId, qty) => {
    if (qty < 1) return removeFromCart(partId)
    setCart(prev => prev.map(i => i.partId === partId ? { ...i, quantity: qty } : i))
  }

  const clearCart = () => setCart([])

  const total = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <CartContext.Provider value={{ cart, cartLoaded, addToCart, removeFromCart, updateQuantity, clearCart, total, itemCount, handleLogin, handleLogout }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)

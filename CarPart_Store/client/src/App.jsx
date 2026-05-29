import { Routes, Route, Navigate } from 'react-router-dom'
import { CartProvider } from './context/CartContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import BrandStore from './pages/BrandStore'
import Cart from './pages/Cart'
import ProductPage from './pages/ProductPage'
import Checkout from './pages/Checkout'
import OrderHistory from './pages/OrderHistory'
import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminParts from './pages/admin/AdminParts'
import AdminOrders from './pages/admin/AdminOrders'
import AdminUsers from './pages/admin/AdminUsers'

function AdminRoute({ children }) {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  if (!user)                  return <Navigate to="/login" replace />
  if (user.role !== 'admin')  return <Navigate to="/brands" replace />
  return children
}

function App() {
  return (
    <CartProvider>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/brands" element={<Home />} />
        <Route path="/store/:brand" element={<BrandStore />} />
        <Route path="/store/:brand/:partId" element={<ProductPage />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<OrderHistory />} />

        {/* 404 */}
        <Route path="*" element={
          <div className="min-h-screen bg-[#111] flex flex-col items-center justify-center gap-4">
            <p className="text-white/15 text-xs tracking-[0.3em] uppercase">404</p>
            <p className="text-white/40 text-sm tracking-wide">Page not found</p>
            <button onClick={() => window.history.back()}
              className="mt-4 text-xs tracking-widest uppercase text-white/25 hover:text-white/50 border-b border-white/15 hover:border-white/30 pb-0.5 transition-colors">
              Go Back
            </button>
          </div>
        } />

        {/* Admin */}
        <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="parts"  element={<AdminParts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="users"  element={<AdminUsers />} />
        </Route>
      </Routes>
    </CartProvider>
  )
}

export default App

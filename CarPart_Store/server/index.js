const express   = require('express')
const cors      = require('cors')
const path      = require('path')
const rateLimit = require('express-rate-limit')
require('dotenv').config()
const connectDB = require('./db')

const app  = express()
const PORT = process.env.PORT || 5000
const isProd = process.env.NODE_ENV === 'production'

connectDB()

// Allow only the known frontend origin in production
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(',')
app.use(cors({
  origin: (origin, cb) => {
    // allow same-origin / server-to-server calls (no origin header)
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true)
    cb(new Error('Not allowed by CORS'))
  },
}))
app.use(express.json())

// Rate-limit authentication endpoints: max 20 requests per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later.' },
})

// API routes
app.use('/api/auth',    authLimiter, require('./routes/auth'))
app.use('/api/parts',   require('./routes/parts'))
app.use('/api/cart',    require('./routes/cart'))
app.use('/api/orders',  require('./routes/orders'))
app.use('/api/admin',   require('./routes/admin'))
app.use('/api/ws',      require('./routes/webservice'))
app.use('/api/geocode', require('./routes/geocode'))

// In production, serve the built React frontend
if (isProd) {
  const clientDist = path.join(__dirname, '../client/dist')
  app.use(express.static(clientDist))
  // All non-API routes go to React (handles client-side routing)
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

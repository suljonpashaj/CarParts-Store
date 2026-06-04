const express = require('express')
const cors    = require('cors')
const path    = require('path')
require('dotenv').config()
const connectDB = require('./db')

const app  = express()
const PORT = process.env.PORT || 5000
const isProd = process.env.NODE_ENV === 'production'

connectDB()

app.use(cors({ origin: isProd ? '*' : 'http://localhost:3000' }))
app.use(express.json())

// API routes
app.use('/api/auth',    require('./routes/auth'))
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

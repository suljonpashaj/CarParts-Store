const express = require('express')
const cors = require('cors')
require('dotenv').config()
const connectDB = require('./db')

const app = express()
const PORT = process.env.PORT || 5000

connectDB()

app.use(cors({ origin: 'http://localhost:3000' }))
app.use(express.json())

// Routes
app.use('/api/auth', require('./routes/auth'))
app.use('/api/parts', require('./routes/parts'))
app.use('/api/cart',   require('./routes/cart'))
app.use('/api/orders', require('./routes/orders'))
app.use('/api/admin',  require('./routes/admin'))
app.use('/api/ws',      require('./routes/webservice'))
app.use('/api/geocode', require('./routes/geocode'))

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

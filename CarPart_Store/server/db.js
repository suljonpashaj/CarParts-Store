const mongoose = require('mongoose')

const connectDB = async () => {
  const conn = await mongoose.connect(process.env.MONGO_URI, {
    tls: true,
    tlsAllowInvalidCertificates: false,
  })
  console.log(`MongoDB connected: ${conn.connection.host}`)
}

module.exports = connectDB

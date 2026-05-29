require('dotenv').config({ path: require('path').join(__dirname, '../.env') })
const mongoose = require('mongoose')
const User = require('../models/User')

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const result = await User.updateMany(
    { $or: [{ discountTier: null }, { discountTier: { $exists: false } }] },
    { $set: { discountTier: 'bronze' } }
  )
  console.log(`Updated ${result.modifiedCount} user(s) to bronze tier`)
  await mongoose.disconnect()
})

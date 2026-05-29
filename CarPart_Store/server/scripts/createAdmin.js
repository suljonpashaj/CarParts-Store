require('dotenv').config({ path: require('path').join(__dirname, '../.env') })
const mongoose = require('mongoose')
const bcrypt   = require('bcryptjs')
const crypto   = require('crypto')
const User     = require('../models/User')

mongoose.connect(process.env.MONGO_URI).then(async () => {
  // Ensure no admin has a discount tier
  await User.updateMany({ role: 'admin' }, { $set: { discountTier: null } })

  const email = 'admin@carparts.com'
  const existing = await User.findOne({ email })
  if (existing) {
    console.log('Admin account already exists:', email)
  } else {
    await User.create({
      name:         'Admin',
      email,
      passwordHash: await bcrypt.hash('Admin1234!', 10),
      role:         'admin',
      discountTier: null,
      apiKey:       crypto.randomBytes(32).toString('hex'),
    })
    console.log('Admin account created — email: admin@carparts.com  password: Admin1234!')
  }

  await mongoose.disconnect()
})

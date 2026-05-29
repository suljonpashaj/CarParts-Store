const express = require('express')
const router = express.Router()
const { protect: auth } = require('../middleware/authMiddleware')
const { getCart, updateCart } = require('../controllers/cartController')

router.get('/', auth, getCart)
router.put('/', auth, updateCart)

module.exports = router

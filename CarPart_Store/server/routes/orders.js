const express = require('express')
const router  = express.Router()
const { protect, optionalAuth } = require('../middleware/authMiddleware')
const { createOrder, getOrders } = require('../controllers/orderController')

router.post('/', optionalAuth, createOrder)  // guests allowed
router.get('/',  protect,      getOrders)    // must be logged in to view history

module.exports = router

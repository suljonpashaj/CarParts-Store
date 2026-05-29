const express = require('express')
const router = express.Router()
const { getParts, getPartById } = require('../controllers/partsController')

router.get('/', getParts)
router.get('/:id', getPartById)

module.exports = router

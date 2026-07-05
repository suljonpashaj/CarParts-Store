const express  = require('express')
const path     = require('path')
const multer   = require('multer')
const router   = express.Router()
const { protect }   = require('../middleware/authMiddleware')
const { adminOnly } = require('../middleware/adminMiddleware')
const ctrl = require('../controllers/adminController')

const guard = [protect, adminOnly]

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../client/public/parts/uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`)
  },
})
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif'])
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    if (!file.mimetype.startsWith('image/') || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error('Only image files (jpg, jpeg, png, webp, gif) are allowed'))
    }
    cb(null, true)
  },
})

router.post('/upload', ...guard, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
  res.json({ url: `/parts/uploads/${req.file.filename}` })
})

router.get('/stats',        ...guard, ctrl.getStats)
router.get('/parts',        ...guard, ctrl.getAllParts)
router.post('/parts',       ...guard, ctrl.addPart)
router.put('/parts/:id',    ...guard, ctrl.updatePart)
router.delete('/parts/:id', ...guard, ctrl.deletePart)
router.get('/orders',              ...guard, ctrl.getAllOrders)
router.patch('/orders/:id/status', ...guard, ctrl.updateShippingStatus)
router.get('/users',        ...guard, ctrl.getAllUsers)
router.post('/users',       ...guard, ctrl.addUser)
router.put('/users/:id',    ...guard, ctrl.updateUser)
router.delete('/users/:id', ...guard, ctrl.deleteUser)

module.exports = router

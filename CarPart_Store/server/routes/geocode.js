const express = require('express')
const router  = express.Router()

// GET /api/geocode/search?q=New+York
// Returns [{lat, lon, display_name}] — same shape the frontend expects
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query
    if (!q?.trim()) return res.json([])
    const url  = `https://photon.komoot.io/api/?q=${encodeURIComponent(q.trim())}&limit=5&lang=en`
    const r    = await fetch(url)
    const data = await r.json()
    const results = (data.features || []).map(f => {
      const p    = f.properties
      const parts = [p.name, p.city, p.state, p.country].filter(Boolean)
      const unique = [...new Set(parts)]
      return {
        lat:          f.geometry.coordinates[1],
        lon:          f.geometry.coordinates[0],
        display_name: unique.join(', '),
        country:      p.country || '',
      }
    })
    res.json(results)
  } catch (err) {
    console.error('geocode/search:', err.message)
    res.json([])
  }
})

// GET /api/geocode/reverse?lat=40.71&lng=-74.00
router.get('/reverse', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat)
    const lng = parseFloat(req.query.lng)
    if (!isFinite(lat) || !isFinite(lng)) return res.json({})
    const url  = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`
    const r    = await fetch(url)
    const data = await r.json()
    const country = data.features?.[0]?.properties?.country || 'Unknown'
    res.json({ address: { country } })
  } catch (err) {
    console.error('geocode/reverse:', err.message)
    res.json({ address: { country: 'Unknown' } })
  }
})

module.exports = router

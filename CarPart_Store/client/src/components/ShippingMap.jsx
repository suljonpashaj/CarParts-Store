import { useState, useEffect, useCallback, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const TIRANA   = [41.3275, 19.8187]
const WORLD_BOUNDS = [[-85, -180], [85, 180]]

function haversine(lat1, lon1, lat2, lon2) {
  const R    = 6371
  const toRad = d => d * Math.PI / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a    = Math.sin(dLat / 2) ** 2
             + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// Scales linearly with no cap — longer distance = higher cost
function calcShipping(km) {
  return Math.max(3, Math.round(km * 0.018))
}

const originIcon = L.divIcon({
  className: '',
  html: '<div style="width:12px;height:12px;background:#ef4444;border-radius:50%;border:2px solid white;box-shadow:0 1px 8px rgba(0,0,0,.7)"></div>',
  iconSize: [12, 12], iconAnchor: [6, 6],
})
const destIcon = L.divIcon({
  className: '',
  html: '<div style="width:14px;height:14px;background:#3b82f6;border-radius:50%;border:2px solid white;box-shadow:0 1px 8px rgba(0,0,0,.7)"></div>',
  iconSize: [14, 14], iconAnchor: [7, 7],
})

function MapController({ flyTo, onClick }) {
  const map = useMap()
  useMapEvents({ click: e => onClick(e.latlng) })
  useEffect(() => {
    if (flyTo) map.flyTo(flyTo, Math.max(map.getZoom(), 9))
  }, [flyTo])
  return null
}

export default function ShippingMap({ onChange, initialData }) {
  const [markerPos,    setMarkerPos]    = useState(initialData ? [initialData.lat, initialData.lng] : null)
  const [shippingInfo, setShippingInfo] = useState(
    initialData ? { distanceKm: initialData.distanceKm, cost: initialData.shippingCost } : null
  )
  const [flyTo,      setFlyTo]      = useState(null)
  const [query,      setQuery]      = useState('')
  const [results,    setResults]    = useState([])   // dropdown results
  const [searching,  setSearching]  = useState(false)
  const [geocoding,  setGeocoding]  = useState(false)
  const [showDrop,   setShowDrop]   = useState(false)
  const dropRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = e => { if (dropRef.current && !dropRef.current.contains(e.target)) setShowDrop(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const processLocation = useCallback(async (lat, lng) => {
    const km   = Math.round(haversine(TIRANA[0], TIRANA[1], lat, lng))
    const cost = calcShipping(km)
    setMarkerPos([lat, lng])
    setShippingInfo({ distanceKm: km, cost })
    setGeocoding(true)
    try {
      const res  = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`)
      const data = await res.json()
      const country = data.address?.country || 'Unknown'
      onChange({ lat, lng, distanceKm: km, shippingCost: cost, country })
    } catch {
      onChange({ lat, lng, distanceKm: km, shippingCost: cost, country: 'Unknown' })
    } finally {
      setGeocoding(false)
    }
  }, [onChange])

  const handleMapClick  = useCallback(({ lat, lng }) => processLocation(lat, lng), [processLocation])
  const handleDragEnd   = useCallback(e => {
    const { lat, lng } = e.target.getLatLng()
    processLocation(lat, lng)
  }, [processLocation])

  const handleSearch = async () => {
    if (!query.trim()) return
    setSearching(true)
    setResults([])
    setShowDrop(false)
    try {
      const res  = await fetch(`/api/geocode/search?q=${encodeURIComponent(query.trim())}`)
      const data = await res.json()
      if (data.length > 0) {
        setResults(data)
        setShowDrop(true)
      } else {
        setResults([])
        setShowDrop(true) // show "no results" message
      }
    } catch (err) {
      console.error('Search error:', err)
    } finally {
      setSearching(false)
    }
  }

  const pickResult = result => {
    const lat = parseFloat(result.lat)
    const lng = parseFloat(result.lon)
    setFlyTo([lat, lng])
    processLocation(lat, lng)
    setQuery(result.display_name.split(',').slice(0, 2).join(','))
    setShowDrop(false)
    setResults([])
  }

  const handleMyLocation = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude: lat, longitude: lng } = pos.coords
      setFlyTo([lat, lng])
      processLocation(lat, lng)
    })
  }

  return (
    <div className="flex flex-col gap-3">

      {/* Search row — div NOT form, to avoid submitting the outer checkout form */}
      <div className="flex gap-2 relative" ref={dropRef}>
        <div className="flex-1 relative">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Search city or address… (e.g. New York, Berlin)"
            className="w-full bg-[#1a1a1a] border border-white/10 rounded px-4 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40 transition"
          />

          {/* Dropdown */}
          {showDrop && (
            <div className="absolute top-full left-0 right-0 z-[9999] mt-1 bg-[#1e1e1e] border border-white/15 rounded shadow-2xl overflow-hidden">
              {results.length === 0 ? (
                <div className="px-4 py-3 text-white/30 text-xs tracking-wide">No results found</div>
              ) : (
                results.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => pickResult(r)}
                    className="w-full text-left px-4 py-2.5 text-xs text-white/60 hover:bg-white/8 hover:text-white transition-colors border-b border-white/5 last:border-0 truncate"
                  >
                    {r.display_name}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <button type="button" onClick={handleSearch} disabled={searching}
          className="px-4 py-2.5 bg-white/8 border border-white/10 rounded text-white/60 text-xs tracking-widest uppercase hover:bg-white/12 transition disabled:opacity-40 shrink-0">
          {searching ? '…' : 'Find'}
        </button>
        <button type="button" onClick={handleMyLocation} title="Use my current location"
          className="px-3 py-2.5 bg-white/8 border border-white/10 rounded text-white/60 hover:bg-white/12 transition shrink-0">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3"/>
            <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
            <line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>
          </svg>
        </button>
      </div>

      {/* Map — bounded to world extent, no wrapping */}
      <div className="rounded overflow-hidden border border-white/10" style={{ height: 280 }}>
        <MapContainer
          center={markerPos || [48, 15]}
          zoom={markerPos ? 8 : 4}
          minZoom={2}
          maxZoom={18}
          maxBounds={WORLD_BOUNDS}
          maxBoundsViscosity={1.0}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
            noWrap={true}
          />
          <MapController flyTo={flyTo} onClick={handleMapClick} />

          <Marker position={TIRANA} icon={originIcon} />

          {markerPos && (
            <>
              <Marker
                position={markerPos}
                icon={destIcon}
                draggable={true}
                eventHandlers={{ dragend: handleDragEnd }}
              />
              <Polyline
                positions={[TIRANA, markerPos]}
                color="#3b82f6" weight={1.5} dashArray="6,5" opacity={0.55}
              />
            </>
          )}
        </MapContainer>
      </div>

      {/* Info row */}
      {!markerPos ? (
        <p className="text-white/20 text-xs tracking-wide text-center py-1">
          Search an address, click the map, or use the location button to set your delivery point
        </p>
      ) : (
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
            <span className="text-white/30">Tirana</span>
            <span className="text-white/15 mx-0.5">→</span>
            <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
            <span className="text-white/45">{geocoding ? 'Detecting…' : 'Delivery point'}</span>
          </div>
          <div className="text-right text-xs">
            <span className="text-white/35">{shippingInfo?.distanceKm?.toLocaleString()} km · </span>
            <span className="text-white/80 font-semibold text-sm">€{shippingInfo?.cost?.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  )
}

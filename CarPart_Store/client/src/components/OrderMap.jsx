import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const TIRANA = [41.3275, 19.8187]

const originIcon = L.divIcon({
  className: '',
  html: '<div style="width:10px;height:10px;background:#ef4444;border-radius:50%;border:2px solid white;box-shadow:0 1px 6px rgba(0,0,0,.8)"></div>',
  iconSize: [10, 10], iconAnchor: [5, 5],
})
const destIcon = L.divIcon({
  className: '',
  html: '<div style="width:12px;height:12px;background:#3b82f6;border-radius:50%;border:2px solid white;box-shadow:0 1px 6px rgba(0,0,0,.8)"></div>',
  iconSize: [12, 12], iconAnchor: [6, 6],
})

export default function OrderMap({ lat, lng, distanceKm, country }) {
  if (!lat || !lng) return (
    <p className="text-white/20 text-xs tracking-wide italic">No map coordinates for this order</p>
  )

  const dest   = [lat, lng]
  // Center map between Tirana and destination
  const midLat = (TIRANA[0] + lat) / 2
  const midLng = (TIRANA[1] + lng) / 2

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded overflow-hidden border border-white/8" style={{ height: 200 }}>
        <MapContainer
          center={[midLat, midLng]}
          zoom={3}
          zoomControl={false}
          dragging={false}
          scrollWheelZoom={false}
          doubleClickZoom={false}
          touchZoom={false}
          keyboard={false}
          style={{ height: '100%', width: '100%' }}
          attributionControl={false}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            noWrap={true}
          />
          <Marker position={TIRANA} icon={originIcon} />
          <Marker position={dest}   icon={destIcon}   />
          <Polyline
            positions={[TIRANA, dest]}
            color="#3b82f6" weight={1.5} dashArray="5,5" opacity={0.5}
          />
        </MapContainer>
      </div>
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
          <span className="text-white/25">Tirana</span>
          <span className="text-white/15 mx-0.5">→</span>
          <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
          <span className="text-white/45">{country || 'Unknown'}</span>
        </div>
        {distanceKm && (
          <span className="text-xs text-white/30">{distanceKm?.toLocaleString()} km</span>
        )}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'

const brands = [
  {
    name: 'Porsche',
    slug: 'porsche',
    tagline: 'There Is No Substitute',
    logo: '/logo-porsche.png',
    logoHeight: 150,
    logoHeightHover: 243,
    bgImage: '/bg-porsche.jpg',
    accent: '#C8A951',
    accentText: '#e8c96a',
  },
  {
    name: 'Mercedes',
    slug: 'mercedes',
    tagline: 'The Best or Nothing',
    logo: '/logo-mercedes.png',
    logoHeight: 380,
    logoHeightHover: 342,
    bgImage: '/bg-mercedes.jpg',
    accent: '#C0C0C0',
    accentText: '#e0e0e0',
  },
  {
    name: 'BMW',
    slug: 'bmw',
    tagline: 'The Ultimate Driving Machine',
    logo: '/logo-bmw.png',
    logoHeight: 180,
    logoHeightHover: 243,
    bgImage: '/bg-bmw.jpg',
    accent: '#2d7dd2',
    accentText: '#5ba3f5',
  },
  {
    name: 'Audi',
    slug: 'audi',
    tagline: 'Vorsprung durch Technik',
    logo: '/logo-audi.png',
    logoHeight: 180,
    logoHeightHover: 243,
    bgImage: '/bg-audi.jpg',
    accent: '#CC0000',
    accentText: '#ff4444',
  },
  {
    name: 'Volkswagen',
    slug: 'volkswagen',
    tagline: 'Das Auto',
    logo: '/logo-volkswagen.png',
    logoHeight: 180,
    logoHeightHover: 243,
    bgImage: '/bg-volkswagen.jpg',
    accent: '#1a6eff',
    accentText: '#5599ff',
  },
]

export default function Home() {
  const [hovered, setHovered] = useState(null)
  const navigate = useNavigate()
  const { handleLogout } = useCart()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-black">

      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-8 py-5">
        <span className="text-white font-black text-lg tracking-[0.25em] uppercase">
          CarParts
        </span>
        <div className="flex items-center gap-6">
          {user ? (
            <>
              <span className="text-white/40 text-sm">
                {user.discountTier && (
                  <span className="mr-2 uppercase text-xs tracking-widest"
                    style={{ color: user.discountTier === 'gold' ? '#C8A951' : user.discountTier === 'silver' ? '#C0C0C0' : '#CD7F32' }}>
                    {user.discountTier}
                  </span>
                )}
                {user.name}
              </span>
              <button
                onClick={() => { handleLogout(); localStorage.clear(); navigate('/') }}
                className="text-white/30 text-sm hover:text-white transition-colors duration-200"
              >
                Sign out
              </button>
            </>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="text-white/50 text-sm hover:text-white transition-colors duration-200"
            >
              Sign in
            </button>
          )}
        </div>
      </div>

      {/* Brand columns */}
      <div className="flex h-full">
        {brands.map((brand) => {
          const isHovered = hovered === brand.slug
          const isCompressed = hovered !== null && !isHovered

          return (
            <div
              key={brand.slug}
              className="relative flex flex-col items-center justify-end pb-14 cursor-pointer overflow-hidden"
              style={{
                flex: isHovered ? '1.8' : isCompressed ? '0.75' : '1',
                transition: 'flex 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                backgroundImage: `url(${brand.bgImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
              onMouseEnter={() => setHovered(brand.slug)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => navigate(`/store/${brand.slug}`)}
            >
              {/* Dark overlay */}
              <div
                className="absolute inset-0"
                style={{ backgroundColor: isHovered ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.65)', transition: 'background-color 0.5s ease' }}
              />

              {/* Vertical separator */}
              <div className="absolute top-0 right-0 bottom-0 w-[2px] bg-white/30" />

              {/* Bottom accent bar */}
              <div
                className="absolute bottom-0 left-0 right-0 h-[3px]"
                style={{
                  backgroundColor: brand.accent,
                  opacity: isHovered ? 1 : 0,
                  transition: 'opacity 0.4s ease',
                }}
              />

              {/* Logo — fixed at 38% from top so all logos align */}
              <div className="absolute left-1/2 z-10" style={{ top: '38%', transform: 'translate(-50%, -50%)' }}>
                <img
                  src={brand.logo}
                  alt={brand.name}
                  className="object-contain"
                  style={{
                    height: isHovered && brand.logoHeightHover ? `${brand.logoHeightHover}px` : `${brand.logoHeight}px`,
                    transition: 'height 0.4s ease',
                    width: 'auto',
                    filter: 'drop-shadow(0 4px 24px rgba(0,0,0,0.8))',
                  }}
                />
              </div>

              {/* Bottom content */}
              <div className="relative z-10 flex flex-col items-center gap-4 px-6 w-full">

                {/* Brand name */}
                <h2
                  className="font-black uppercase text-white text-center leading-none tracking-widest whitespace-nowrap"
                  style={{
                    fontSize: isHovered ? '2rem' : '1.1rem',
                    opacity: 1,
                    transition: 'font-size 0.4s ease, opacity 0.3s ease',
                    writingMode: isHovered ? 'horizontal-tb' : 'vertical-rl',
                    transform: isHovered ? 'none' : 'rotate(180deg)',
                  }}
                >
                  {brand.name}
                </h2>

                {/* Tagline */}
                <p
                  className="text-center text-sm tracking-wide"
                  style={{
                    color: brand.accentText,
                    opacity: isHovered ? 0.85 : 0,
                    transform: isHovered ? 'translateY(0)' : 'translateY(12px)',
                    transition: 'opacity 0.35s ease 0.1s, transform 0.35s ease 0.1s',
                    maxWidth: '220px',
                    fontStyle: 'italic',
                  }}
                >
                  "{brand.tagline}"
                </p>

                {/* CTA */}
                <div
                  className="flex items-center gap-2 border-b pb-1"
                  style={{
                    borderColor: brand.accent,
                    opacity: isHovered ? 1 : 0,
                    transform: isHovered ? 'translateY(0)' : 'translateY(12px)',
                    transition: 'opacity 0.35s ease 0.15s, transform 0.35s ease 0.15s',
                  }}
                >
                  <span className="text-white text-xs font-bold tracking-[0.2em] uppercase">
                    View Parts
                  </span>
                  <span className="text-white text-sm">→</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import Icon from '../ui/Icon.jsx'

const DESTINATIONS = [
  { id: 'home', label: 'Home' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'particles', label: 'Particles' },
  { id: 'fractals', label: 'Fractals' },
  { id: 'settings', label: 'Settings' },
  { id: 'about', label: 'About' },
]

function LandingNav({ onSelectWorkspace }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeDestination, setActiveDestination] = useState('home')
  const menuButtonRef = useRef(null)
  const linksRef = useRef(null)

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  function toggleMenu() {
    setMenuOpen((current) => {
      const next = !current
      if (next) {
        window.requestAnimationFrame(() => linksRef.current?.querySelector('button')?.focus())
      }
      return next
    })
  }

  function selectDestination(id) {
    setMenuOpen(false)
    setActiveDestination(id)

    if (id === 'about') {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.getElementById('home-about')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
      return
    }

    onSelectWorkspace(id)
    if (id === 'home') {
      window.requestAnimationFrame(() => {
        document.querySelector('.home-workspace')?.scrollTo({ top: 0, behavior: 'smooth' })
      })
    }
  }

  return (
    <nav className="home-nav" aria-label="Landing page navigation">
      <button
        className="home-nav__brand"
        type="button"
        onClick={() => selectDestination('home')}
        aria-label="Artgorithm home"
      >
        <span className="home-nav__brand-mark"><Icon name="patterns" size={18} /></span>
        <span>Artgorithm</span>
      </button>

      <button
        ref={menuButtonRef}
        className="home-nav__menu-button"
        type="button"
        onClick={toggleMenu}
        aria-expanded={menuOpen}
        aria-controls="landing-navigation-links"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
      >
        <Icon name={menuOpen ? 'close' : 'menu'} size={18} />
      </button>

      <div
        ref={linksRef}
        id="landing-navigation-links"
        className={`home-nav__links${menuOpen ? ' is-open' : ''}`}
      >
        {DESTINATIONS.map(({ id, label }) => (
          <button
            key={id}
            className={`home-nav__link${activeDestination === id ? ' is-active' : ''}`}
            type="button"
            onClick={() => selectDestination(id)}
            aria-current={activeDestination === id
              ? (id === 'about' ? 'location' : 'page')
              : undefined}
          >
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}

export default LandingNav

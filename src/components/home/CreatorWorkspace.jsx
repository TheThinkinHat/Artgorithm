import { useCallback, useState } from 'react'
import { CREATOR_CONTENT } from '../../content/landingContent.js'
import CreatorHoneycomb from './CreatorHoneycomb.jsx'
import HexagonalBackground from './HexagonalBackground.jsx'
import LandingNav from './LandingNav.jsx'

function CreatorWorkspace({ onSelectWorkspace, reducedMotion, theme = 'dark' }) {
  const [contentReady, setContentReady] = useState(false)
  const handleComplete = useCallback(() => setContentReady(true), [])

  return (
    <div className="home-workspace creator-workspace">
      <HexagonalBackground reducedMotion interactive={false} theme={theme} />
      <div className={`home-page creator-page${contentReady ? ' is-ready' : ''}`}>
        <LandingNav onSelectWorkspace={onSelectWorkspace} />
        <section className="creator-composition" aria-label="About the creator">
          <CreatorHoneycomb
            reducedMotion={reducedMotion}
            theme={theme}
            onComplete={handleComplete}
          />
          <article className="creator-card creator-card--portrait">
            <div className="creator-card__label">
              <span className="creator-card__dot" />
              CREATOR PORTRAIT
            </div>
            <div className="creator-card__portrait">
              {CREATOR_CONTENT.portraitImage
                ? <img src={CREATOR_CONTENT.portraitImage} alt={`Portrait of ${CREATOR_CONTENT.name}`} />
                : <span>{CREATOR_CONTENT.portraitPlaceholder}</span>}
            </div>
          </article>
          <article className="creator-card creator-card--description">
            <span className="eyebrow">THE CREATOR</span>
            <h1>{CREATOR_CONTENT.name}</h1>
            <p className="creator-card__role">{CREATOR_CONTENT.role}</p>
            <p>{CREATOR_CONTENT.biography}</p>
            <button
              className="home-button home-button--secondary"
              type="button"
              onClick={() => onSelectWorkspace('home')}
            >
              Back to landing page
            </button>
          </article>
        </section>
        <footer className="home-watermark">
          Created by - Justine Karl D. Agustin
        </footer>
      </div>
    </div>
  )
}

export default CreatorWorkspace

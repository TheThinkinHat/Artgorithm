import { useEffect, useRef } from 'react'
import { initializeCanvas } from '../../engine/canvas.js'
import { renderCanvas } from '../../engine/renderer.js'
import {
  DEFAULT_COLOR_CONFIG,
  DEFAULT_PATTERN_PARAMETERS,
  GENERATOR_BY_ID,
} from '../../generators/patterns/index.js'
import { CREATIVE_FEATURES } from '../../content/landingContent.js'
import Icon from '../ui/Icon.jsx'
import AboutSection from './AboutSection.jsx'
import HexagonalBackground from './HexagonalBackground.jsx'
import LandingNav from './LandingNav.jsx'

const PREVIEW_WIDTH = 960
const PREVIEW_HEIGHT = 640

function ArtworkPreview() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    try {
      const context = initializeCanvas(canvas, {
        width: PREVIEW_WIDTH,
        height: PREVIEW_HEIGHT,
        pixelRatio: 1,
      })
      const generator = GENERATOR_BY_ID.mandala
      renderCanvas(context, {
        width: PREVIEW_WIDTH,
        height: PREVIEW_HEIGHT,
        background: '#111318',
        pattern: {
          generator,
          parameters: { ...DEFAULT_PATTERN_PARAMETERS.mandala },
          colors: DEFAULT_COLOR_CONFIG,
          seed: 24681357,
          rendering: { pixelRatio: 1 },
        },
      })
    } catch (error) {
      console.error('Unable to render the welcome artwork preview.', error)
    }

    return undefined
  }, [])

  return (
    <div className="home-art-preview">
      <canvas
        ref={canvasRef}
        width={PREVIEW_WIDTH}
        height={PREVIEW_HEIGHT}
        aria-label="Procedurally generated mandala artwork preview"
      />
      <span className="home-art-preview__caption">
        <span className="home-art-preview__indicator" />
        GENERATED LOCALLY · MANDALA STUDY
      </span>
    </div>
  )
}

function HomeWorkspace({
  onOpenStudio,
  onOpenGuide,
  onSelectWorkspace,
  onOpenCreator,
  reducedMotion,
  theme = 'dark',
}) {
  return (
    <div className="home-workspace">
      <HexagonalBackground reducedMotion={reducedMotion} interactive theme={theme} />
      <div className="home-page">
        <LandingNav onSelectWorkspace={onSelectWorkspace} />
        <section className="home-hero" data-tour="home-hero">
          <div className="home-hero__copy">
            <span className="eyebrow">A PROCEDURAL ART STUDIO</span>
            <h1>Create Something <span>Extraordinary.</span></h1>
            <p>
              Explore mathematical patterns, experiment with particles, discover
              fractals, and create original artwork through generative algorithms.
            </p>
            <div className="home-hero__actions">
              <button className="home-button home-button--primary" type="button" onClick={onOpenStudio}>
                <Icon name="sparkle" size={16} />
                Open Studio
              </button>
              <button className="home-button home-button--secondary" type="button" onClick={onOpenGuide}>
                <Icon name="help" size={16} />
                Explore the Guide
              </button>
            </div>
            <div className="home-hero__note">
              <span className="home-hero__note-mark" />
              A hands-on workspace for curious minds and visual experimenters.
            </div>
          </div>
          <ArtworkPreview />
        </section>

        <section className="home-tools" aria-labelledby="home-tools-title">
          <div className="home-section-heading">
            <div>
              <span className="eyebrow">YOUR CREATIVE TOOLKIT</span>
              <h2 id="home-tools-title">Choose a direction</h2>
            </div>
            <span className="home-section-heading__aside">FOUR WAYS TO BEGIN</span>
          </div>
          <div className="home-feature-grid">
            {CREATIVE_FEATURES.map((feature, index) => (
              <button
                key={feature.id}
                className="home-feature"
                type="button"
                onClick={() => onSelectWorkspace(feature.id)}
              >
                <span className="home-feature__topline">
                  <span className="home-feature__icon"><Icon name={feature.icon} size={19} /></span>
                  <span className="home-feature__number">0{index + 1}</span>
                </span>
                <strong>{feature.title}</strong>
                <span className="home-feature__description">{feature.description}</span>
                <span className="home-feature__link">Open workspace <span aria-hidden="true">→</span></span>
              </button>
            ))}
          </div>
        </section>

        <section className="home-process" aria-labelledby="home-process-title">
          <div className="home-section-heading">
            <div>
              <span className="eyebrow">A SIMPLE CREATIVE LOOP</span>
              <h2 id="home-process-title">From first sketch to finished image</h2>
            </div>
          </div>
          <ol className="home-process__steps">
            {[
              'Choose a creative generator',
              'Experiment with its parameters',
              'Customize colors and visual properties',
              'Save a preset or export your artwork',
            ].map((step, index) => (
              <li key={step}>
                <span>0{index + 1}</span>
                <strong>{step}</strong>
              </li>
            ))}
          </ol>
        </section>

        <AboutSection onOpenCreator={onOpenCreator} />

        <section className="home-get-started">
          <div>
            <span className="eyebrow">READY WHEN YOU ARE</span>
            <h2>Start with a pattern. See where it takes you.</h2>
          </div>
          <div className="home-get-started__actions">
            <button className="home-button home-button--primary" type="button" onClick={onOpenStudio}>
              Open Studio <span aria-hidden="true">→</span>
            </button>
            <button className="text-button" type="button" onClick={onOpenGuide}>Take the quick guide</button>
          </div>
        </section>
        <footer className="home-watermark">
          Created by - Justine Karl D. Agustin
        </footer>
      </div>
    </div>
  )
}

export default HomeWorkspace

import { ABOUT_FEATURES } from '../../content/landingContent.js'
import Icon from '../ui/Icon.jsx'

function AboutSection({ onOpenCreator }) {
  return (
    <section id="home-about" className="home-about" aria-labelledby="home-about-title">
      <div className="home-about__intro">
        <div>
          <span className="eyebrow">ABOUT ARTGORITHM</span>
          <h2 id="home-about-title">Mathematics becomes a creative instrument.</h2>
        </div>
        <div className="home-about__copy">
          <p>
            Artgorithm is a browser-based algorithmic art creation environment
            where artwork is produced through mathematical rules and procedural
            algorithms rather than predefined images.
          </p>
          <p>
            Explore patterns, particle systems, and fractals. Adjust their
            parameters, experiment with palettes and seeds, save presets, and
            export the resulting artwork as PNG images.
          </p>
        </div>
      </div>

      <div className="home-about__features" aria-label="Creative capabilities">
        {ABOUT_FEATURES.map((feature) => (
          <article key={feature.title} className="home-about__feature">
            <span className="home-about__feature-icon">
              <Icon name={feature.icon} size={18} />
            </span>
            <div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="home-about__creator-link">
        <div>
          <span className="eyebrow">MEET THE CREATOR</span>
          <h3>Curiosity, code, and creative exploration.</h3>
        </div>
        <button
          className="home-button home-button--primary"
          type="button"
          onClick={onOpenCreator}
        >
          More about the Creator <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  )
}

export default AboutSection

import heroImage from '../src/assets/hero.png'

const features = [
  { icon: '01', title: 'Creative Strategy', text: 'We turn ambitious ideas into clear, practical digital strategies.' },
  { icon: '02', title: 'Modern Development', text: 'Fast, accessible, and scalable experiences built for every screen.' },
  { icon: '03', title: 'Real Growth', text: 'Data-led decisions that help brands connect and grow with confidence.' },
]

export default function Home({ onNavigate }) {
  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Digital studio</p>
          <h1>We design ideas that <em>move forward.</em></h1>
          <p className="hero-description">
            A creative technology studio helping forward-thinking brands build meaningful products and memorable digital experiences.
          </p>
          <div className="hero-actions">
            <button type="button" className="primary-button" onClick={() => onNavigate('Contact')}>
              Start a project <span aria-hidden="true">↗</span>
            </button>
            <button type="button" className="text-button" onClick={() => onNavigate('Service')}>
              Explore services <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
        <div className="hero-visual" aria-label="Abstract digital layers illustration">
          <div className="hero-glow" />
          <img src={heroImage} alt="Layered digital cubes" />
          <div className="floating-label"><span>Available</span><b>For select projects</b></div>
        </div>
      </section>

      <section className="stats-row" aria-label="Studio statistics">
        <div><strong>120+</strong><span>Projects delivered</span></div>
        <div><strong>08</strong><span>Creative disciplines</span></div>
        <div><strong>96%</strong><span>Client satisfaction</span></div>
        <div><strong>12</strong><span>Global awards</span></div>
      </section>

      <section className="feature-section">
        <div className="section-heading">
          <p className="eyebrow"><span /> What we do</p>
          <h2>Built to make a difference.</h2>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.title}>
              <span className="feature-number">{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
              <button type="button" aria-label={`Learn about ${feature.title}`} onClick={() => onNavigate('Service')}>→</button>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

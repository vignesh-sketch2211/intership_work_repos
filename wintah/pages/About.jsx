const values = [
  ['01', 'Stay curious', 'We ask better questions and explore beyond the obvious answer.'],
  ['02', 'Make it useful', 'Every decision starts with real people and real needs.'],
  ['03', 'Own the outcome', 'We care deeply about the work, not just the handoff.'],
]

export default function About({ onNavigate }) {
  return (
    <>
      <section className="inner-hero">
        <p className="eyebrow"><span /> About us</p>
        <h1>Independent minds.<br /><em>Shared ambition.</em></h1>
        <p>We are a multidisciplinary team of designers, developers, and strategists creating useful, human digital experiences.</p>
      </section>

      <section className="story-grid">
        <div className="story-visual" aria-label="Studio workspace">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="story-mark">NW<span>°</span></div>
        </div>
        <div className="story-copy">
          <p className="eyebrow"><span /> Our story</p>
          <h2>Small team energy. <em>Big picture thinking.</em></h2>
          <p>Northway began with a simple belief: great work happens when strategy and craft live in the same room. Today, we partner with ambitious organizations from first sketch to final launch.</p>
          <p>Our process is collaborative, transparent, and focused on outcomes that last beyond the launch day.</p>
          <button type="button" className="text-button" onClick={() => onNavigate('Contact')}>Meet the team <span>→</span></button>
        </div>
      </section>

      <section className="values-section">
        <div className="section-heading"><p className="eyebrow"><span /> How we work</p><h2>Our principles.</h2></div>
        <div className="values-grid">
          {values.map(([number, title, text]) => <article key={title}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>
    </>
  )
}

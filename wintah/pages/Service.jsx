const services = [
  { number: '01', title: 'Brand Strategy', items: ['Positioning', 'Visual identity', 'Brand systems'] },
  { number: '02', title: 'Digital Design', items: ['UX and UI design', 'Web design', 'Product design'] },
  { number: '03', title: 'Development', items: ['Creative frontend', 'E-commerce', 'Design systems'] },
]

export default function Service({ onNavigate }) {
  return (
    <>
      <section className="inner-hero service-hero">
        <p className="eyebrow"><span /> Our services</p>
        <h1>From clear thinking<br />to <em>remarkable work.</em></h1>
        <p>We combine strategy, design, and technology to create brands and products that people choose.</p>
      </section>

      <section className="services-grid">
        {services.map((service) => (
          <article className="service-card" key={service.title}>
            <span>{service.number}</span>
            <h2>{service.title}</h2>
            <ul>{service.items.map((item) => <li key={item}>{item}</li>)}</ul>
            <button type="button" onClick={() => onNavigate('Contact')} aria-label={`Discuss ${service.title}`}>Discuss this service <b>↗</b></button>
          </article>
        ))}
      </section>

      <section className="process-section">
        <div className="section-heading"><p className="eyebrow"><span /> Our process</p><h2>Simple steps. <em>Strong results.</em></h2></div>
        <div className="process-grid">
          <article><span>01</span><h3>Discover</h3><p>Listen, research, and define the right challenge.</p></article>
          <article><span>02</span><h3>Shape</h3><p>Explore directions and turn ideas into a clear system.</p></article>
          <article><span>03</span><h3>Build</h3><p>Design, develop, test, and refine every detail.</p></article>
          <article><span>04</span><h3>Launch</h3><p>Release confidently and learn what comes next.</p></article>
        </div>
      </section>
    </>
  )
}

import { useState } from 'react'

export default function Contact() {
  const [sent, setSent] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    setSent(true)
    event.currentTarget.reset()
  }

  return (
    <section className="contact-layout">
      <div className="contact-copy">
        <p className="eyebrow"><span /> Contact</p>
        <h1>Have a project<br />in <em>mind?</em></h1>
        <p>Tell us what you are building. We will get back to you within two working days.</p>
        <div className="contact-details">
          <div><span>Email</span><a href="mailto:hello@northway.studio">hello@northway.studio</a></div>
          <div><span>Phone</span><a href="tel:+918123456789">+91 81234 56789</a></div>
          <div><span>Based in</span><p>Coimbatore, India</p></div>
        </div>
      </div>

      <form className="contact-form" onSubmit={handleSubmit}>
        <div className="form-row"><label>Name<input name="name" required placeholder="Your name" /></label><label>Email<input name="email" type="email" required placeholder="you@company.com" /></label></div>
        <label>Project type<select name="type" defaultValue=""><option value="" disabled>Select a service</option><option>Brand Strategy</option><option>Digital Design</option><option>Development</option></select></label>
        <label>Tell us about it<textarea name="message" required rows="5" placeholder="A few details about your goals, timeline, and scope..." /></label>
        <button type="submit" className="primary-button">Send inquiry <span>↗</span></button>
        {sent && <p className="form-success" role="status">Thank you. Your inquiry has been sent.</p>}
      </form>
    </section>
  )
}

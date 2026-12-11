import { useEffect, useState } from 'react'
import './App.css'

const emptyForm = {
  title: '',
  description: '',
  category: 'General',
  priority: 'Normal',
}

function App() {
  const [form, setForm] = useState(emptyForm)
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadTickets() {
      try {
        const response = await fetch('/api/tickets')
        if (!response.ok) {
          throw new Error('Ticket loading failed.')
        }

        const loadedTickets = await response.json()
        if (!Array.isArray(loadedTickets)) {
          throw new Error('Ticket response was invalid.')
        }

        if (active) {
          setTickets(loadedTickets)
        }
      } catch {
        if (active) {
          setError('Unable to load tickets. Please try again.')
        }
      }
    }

    loadTickets()
    return () => {
      active = false
    }
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    try {
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!response.ok) {
        throw new Error('Ticket submission failed.')
      }

      const ticket = await response.json()
      setTickets((currentTickets) => [ticket, ...currentTickets])
      setForm(emptyForm)
    } catch {
      setError('Unable to submit ticket. Please try again.')
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Deskqueue home">
          <span className="brand-mark" aria-hidden="true">D</span>
          <span>deskqueue</span>
        </a>
        <span className="topbar-label">Support desk</span>
      </header>

      <main className="workspace">
        <section className="page-intro" aria-labelledby="page-title">
          <p className="eyebrow">CUSTOMER SUPPORT</p>
          <h1 id="page-title">How can we help?</h1>
          <p className="intro-copy">
            Send a message to our team and we’ll get back to you as soon as we can.
          </p>
        </section>

        <div className="ticket-layout">
          <section className="panel form-panel" aria-labelledby="form-title">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">NEW REQUEST</p>
                <h2 id="form-title">Create a ticket</h2>
              </div>
              <span className="heading-icon" aria-hidden="true">+</span>
            </div>

            <form onSubmit={handleSubmit}>
              <label className="field">
                <span>Subject</span>
                <input
                  autoComplete="off"
                  maxLength="120"
                  name="title"
                  onChange={handleChange}
                  placeholder="What do you need help with?"
                  required
                  value={form.title}
                />
              </label>

              <label className="field">
                <span>Details</span>
                <textarea
                  maxLength="2000"
                  name="description"
                  onChange={handleChange}
                  placeholder="Share a few details so we can help you faster..."
                  required
                  rows="5"
                  value={form.description}
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span>Category</span>
                  <select name="category" onChange={handleChange} value={form.category}>
                    <option>General</option>
                    <option>Technical</option>
                    <option>Billing</option>
                    <option>Account</option>
                  </select>
                </label>
                <label className="field">
                  <span>Priority</span>
                  <select name="priority" onChange={handleChange} value={form.priority}>
                    <option>Low</option>
                    <option>Normal</option>
                    <option>High</option>
                  </select>
                </label>
              </div>

              <button className="submit-button" type="submit">
                Submit ticket
                <span aria-hidden="true">→</span>
              </button>
              {error && <p className="form-note" role="alert">{error}</p>}
              <p className="form-note">Our team typically responds within one business day.</p>
            </form>
          </section>

          <section className="panel tickets-panel" aria-labelledby="tickets-title">
            <div className="panel-heading tickets-heading">
              <div>
                <p className="section-kicker">YOUR REQUESTS</p>
                <h2 id="tickets-title">Submitted tickets</h2>
              </div>
              <span className="ticket-count" aria-label={`${tickets.length} tickets`}>
                {tickets.length}
              </span>
            </div>

            {tickets.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon" aria-hidden="true">✳</span>
                <h3>No tickets yet</h3>
                <p>Your submitted requests will appear here.</p>
              </div>
            ) : (
              <ul className="ticket-list">
                {tickets.map((ticket) => (
                  <li className="ticket-card" key={ticket.id}>
                    <div className="ticket-card-top">
                      <span className={`priority-dot priority-${ticket.priority.toLowerCase()}`} />
                      <span className="ticket-category">{ticket.category}</span>
                      <span className="ticket-status">Open</span>
                    </div>
                    <h3>{ticket.title}</h3>
                    <p className="ticket-description">{ticket.description}</p>
                    <div className="ticket-card-footer">
                      <span>{ticket.createdAt}</span>
                      <span className={`priority-label priority-text-${ticket.priority.toLowerCase()}`}>
                        {ticket.priority} priority
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <footer className="page-footer">
          <span className="footer-status" aria-hidden="true" />
          Deskqueue Support <span>·</span> Here when you need us
        </footer>
      </main>
    </div>
  )
}

export default App

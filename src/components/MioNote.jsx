import { useEffect, useState } from 'react'
import { getMioNote } from '../lib/api'

// Only a leading + and digits make it into the link, so the stored number
// can never turn into anything but a phone call.
function telHref(phone) {
  const clean = String(phone ?? '').replace(/[^\d+]/g, '')
  return /^\+?\d{6,15}$/.test(clean) ? `tel:${clean}` : null
}

/**
 * A note Mio brings to the top of every page while one is switched on in
 * the database. There is deliberately no close button: it stays until it
 * is switched off there. It's checked again whenever the page comes back
 * into view, so switching it off takes effect without a reload. A failed
 * check keeps whatever was showing rather than making the note flicker.
 */
export default function MioNote() {
  const [note, setNote] = useState(null)

  useEffect(() => {
    let cancelled = false
    const load = () =>
      getMioNote()
        .then((next) => {
          if (!cancelled) setNote(next)
        })
        .catch(() => {})
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    load()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', load)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', load)
    }
  }, [])

  if (!note) return null
  const href = telHref(note.phone)

  return (
    <aside className="mio-note" aria-label="A note from Mio">
      <p className="mio-note__from">
        <span aria-hidden="true">💌</span> Mio brought you a note
      </p>
      <p className="mio-note__message">{note.message}</p>
      {href && (
        <a className="btn btn--primary mio-note__call" href={href}>
          <span aria-hidden="true">📞</span> Call her
        </a>
      )}
    </aside>
  )
}

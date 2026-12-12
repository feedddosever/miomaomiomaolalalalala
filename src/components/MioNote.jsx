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
      <SadMio />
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

// Mio sitting with the envelope in his paws, looking sad: ears drooping
// sideways, worried brows, a small frown, droopy whiskers and one tear.
// Same shapes and colours as the kitten elsewhere on the site.
function SadMio() {
  return (
    <svg
      className="sad-mio"
      viewBox="-50 -48 100 112"
      role="img"
      aria-label="Mio looking sad, holding the note"
    >
      <path className="sad-mio__tail" d="M20,52 Q48,50 42,22" />
      <path className="sad-mio__tail-fur" d="M20,52 Q48,50 42,22" />
      <ellipse className="sad-mio__fur" cx="0" cy="34" rx="25" ry="24" />

      {/* the envelope he's holding */}
      <rect className="sad-mio__envelope" x="-15" y="35" width="30" height="20" rx="2" />
      <path className="sad-mio__flap" d="M-15,36 L0,46 L15,36" />
      <path
        className="sad-mio__heart"
        d="M0,52 C-4,48.5 -6,46.5 -4,44.6 C-2.4,43.2 -0.6,44 0,45.4 C0.6,44 2.4,43.2 4,44.6 C6,46.5 4,48.5 0,52 Z"
      />
      <ellipse className="sad-mio__fur" cx="-13" cy="53" rx="7" ry="5" />
      <ellipse className="sad-mio__fur" cx="13" cy="53" rx="7" ry="5" />

      <g transform="translate(0,-2)">
        {/* ears drooping out to the sides */}
        <path className="sad-mio__fur" d="M-16,-12 L-36,-20 L-20,-2 Z" />
        <path className="sad-mio__ear-inner" d="M-18,-11 L-31,-17 L-21,-5 Z" />
        <path className="sad-mio__fur" d="M16,-12 L36,-20 L20,-2 Z" />
        <path className="sad-mio__ear-inner" d="M18,-11 L31,-17 L21,-5 Z" />

        <ellipse className="sad-mio__fur" cx="0" cy="0" rx="23" ry="20" />

        <path className="sad-mio__line" d="M-13,-9 L-5,-12 M5,-12 L13,-9" />
        <ellipse className="sad-mio__eye" cx="-8" cy="-3" rx="2.6" ry="3.2" />
        <ellipse className="sad-mio__eye" cx="8" cy="-3" rx="2.6" ry="3.2" />
        <ellipse className="sad-mio__nose" cx="0" cy="5" rx="3" ry="2.2" />
        <path className="sad-mio__line" d="M-4,11.5 Q0,8.5 4,11.5" />
        <path
          className="sad-mio__whisker"
          d="M6,7 Q17,9 25,14 M6,10 Q16,14 23,20 M-6,7 Q-17,9 -25,14 M-6,10 Q-16,14 -23,20"
        />
        <path className="sad-mio__tear" d="M-9,1.5 C-11,5 -12,7.5 -9,9 C-6,7.5 -7,5 -9,1.5 Z" />
      </g>
    </svg>
  )
}

'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { CourseUi } from '@/lib/course/content'

type Props = { next: string; ui: CourseUi['login']; kid: string }

const card: React.CSSProperties = {
  width: '100%', maxWidth: 440, background: 'var(--surface)', border: '1px solid var(--line)',
  borderRadius: 26, padding: '28px 22px', display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'stretch',
}
const tile: React.CSSProperties = {
  minHeight: 56, borderRadius: 14, fontSize: 20, fontWeight: 500, width: '100%',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '0 20px',
}

function GoogleMark() {
  return (
    <svg width={22} height={22} viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2z" />
      <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" />
    </svg>
  )
}

export default function CourseLoginClient({ next, ui, kid }: Props) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState('')
  const [error, setError] = useState('')

  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
  // kidodo_next: Supabase עלול להחזיר בלי ?next (רשימת הכתובות המותרות) — ה-callback קורא משם
  const parentOnly = () => {
    document.cookie = 'kidodo_child=; path=/; max-age=0'
    document.cookie = `kidodo_next=${encodeURIComponent(next)}; path=/; max-age=900; samesite=lax`
  }

  async function google() {
    setBusy(true); setError(''); parentOnly()
    const { error } = await createClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback() } })
    if (error) { setBusy(false); setError(ui.error) }
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault()
    const to = email.trim()
    if (!to) return
    setBusy(true); setError(''); parentOnly()
    const { error } = await createClient().auth.signInWithOtp({ email: to, options: { emailRedirectTo: callback() } })
    setBusy(false)
    if (error) setError(ui.error); else setSent(ui.emailSent.replace('{email}', to))
  }

  return (
    <main style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, padding: '28px 16px 48px' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/course/blocki-logo.svg" alt="blocki" style={{ width: 130, height: 48, objectFit: 'contain' }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={kid} alt="" className="pop bob" style={{ width: 120, height: 120, objectFit: 'contain' }} />

      <section style={card}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(28px, 7vw, 38px)', fontWeight: 500, lineHeight: 1.15 }}>{ui.title}</h1>
          <p style={{ margin: '8px 0 0', fontSize: 17, color: 'var(--ink-soft)' }}>{ui.sub}</p>
        </div>

        <button type="button" onClick={google} disabled={busy} className="press"
          style={{ ...tile, background: '#fff', color: 'var(--ink)', border: '2px solid var(--line-2)' }}>
          <GoogleMark />{ui.google}
        </button>

        <p aria-hidden style={{ margin: 0, textAlign: 'center', color: 'var(--muted)', fontSize: 16 }}>{ui.or}</p>

        {sent ? (
          <p role="status" style={{ margin: 0, textAlign: 'center', fontSize: 18, background: 'var(--light)', border: '1px solid var(--light-border)', borderRadius: 14, padding: '14px 16px' }}>{sent}</p>
        ) : (
          <form onSubmit={sendLink} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label htmlFor="login-email" style={{ fontSize: 15, color: 'var(--ink-soft)' }}>{ui.emailLabel}</label>
            <input id="login-email" type="email" dir="ltr" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}
              style={{ minHeight: 52, borderRadius: 14, border: '2px solid var(--line-2)', padding: '0 16px', fontSize: 18, background: '#fff', outlineColor: 'var(--primary)', textAlign: 'left' }} />
            <button type="submit" disabled={busy || !email.trim()} className="press c-primary" style={tile}>{ui.emailSend}</button>
          </form>
        )}

        {error && <p role="alert" style={{ margin: 0, textAlign: 'center', color: '#9B6A00', fontWeight: 500 }}>{error}</p>}
      </section>

      <a href={`/login?next=${encodeURIComponent(next)}`} style={{ color: 'var(--muted)', fontSize: 15, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{ui.other}</a>
    </main>
  )
}

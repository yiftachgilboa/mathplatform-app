'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import EntryShell from '@/components/course/EntryShell'
import type { CourseUi } from '@/lib/course/content'
import { prefetch, PRACTICE_ASSETS } from '@/lib/course/practice'
import { STORY_LIVE, storyPage } from '@/lib/course/story'
import { productForDestination, productLabels } from '@/lib/product-navigation'
import { createClient } from '@/lib/supabase/client'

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

function accountCallback(next: string) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = 'kidodo_child=; Path=/; Max-Age=0'
  document.cookie = `kidodo_next=${encodeURIComponent(next)}; Path=/; Max-Age=3600; SameSite=Lax${secure}`
  return `${window.location.origin}/auth/callback`
}

type Props = { next: string; authError: boolean; ui: CourseUi['login']; kid: string }

export default function LoginClient({ next, authError, ui, kid }: Props) {
  const router = useRouter()
  const product = productForDestination(next)
  const isBagrut = product === 'bagrut'
  const title = product === 'course' ? ui.title : product ? `כניסה והרשמה · ${productLabels[product]}` : 'כניסה והרשמה'
  const subtitle = product === 'course' ? ui.sub : isBagrut ? 'תרגול לשאלונים 471 ו־472' : undefined
  // הסרטון הראשון של הסיפור יורד ברקע כבר בזמן הכניסה
  useEffect(() => {
    if (next.startsWith(STORY_LIVE ? '/course' : '/course/map-test')) prefetch([storyPage('open'), ...PRACTICE_ASSETS])
  }, [next])
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(authError ? 'לא הצלחנו לאמת את הכניסה. אפשר לנסות שוב.' : '')
  const [otherError, setOtherError] = useState('')

  async function google() {
    setBusy(true)
    setError('')
    const { error } = await createClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: accountCallback(next) },
    })
    if (error) {
      setBusy(false)
      setError(ui.error)
    }
  }

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const to = email.trim()
    if (!to) return
    setBusy(true)
    setError('')
    const { error } = await createClient().auth.signInWithOtp({
      email: to,
      options: { emailRedirectTo: accountCallback(next), shouldCreateUser: true },
    })
    setBusy(false)
    if (error) setError(ui.error)
    else setSent(ui.emailSent.replace('{email}', to))
  }

  async function passwordLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setOtherError('')
    document.cookie = 'kidodo_child=; Path=/; Max-Age=0'
    const { error } = await createClient().auth.signInWithPassword({
      email: String(fields.get('email')).trim(),
      password: String(fields.get('password')),
    })
    setBusy(false)
    if (error) setOtherError('לא הצלחנו להתחבר. בדקו את האימייל ואת הסיסמה.')
    else router.replace(next)
  }

  async function familyLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setOtherError('')
    try {
      const response = await fetch('/api/child-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childName: String(fields.get('childName')).trim(), code: fields.get('code') }),
      })
      const result = await response.json()
      if (!response.ok) {
        setOtherError(result.error ?? ui.error)
        return
      }
      const { error } = await createClient().auth.verifyOtp({ token_hash: result.hashed_token, type: 'email' })
      if (error) setOtherError(ui.error)
      else router.replace(next)
    } catch {
      setOtherError(ui.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <EntryShell kid={kid} title={title} subtitle={subtitle} footer={<>
      <Link href="/start?choose=1">בחירת אזור לימוד</Link>
      {isBagrut && <Link href="/bagrut/worksheets">לדפי העבודה הפתוחים</Link>}
    </>}>
      <button type="button" onClick={google} disabled={busy} className="press course-entry-tile course-entry-google">
        <GoogleMark />{ui.google}
      </button>
      <p aria-hidden="true" className="course-entry-divider">{ui.or}</p>

      {sent ? <p role="status" className="course-entry-status">{sent}</p> : (
        <form onSubmit={sendLink} className="course-entry-form">
          <label htmlFor="login-email">{ui.emailLabel}</label>
          <input id="login-email" type="email" dir="ltr" autoComplete="email" required
            className="course-entry-input" value={email} onChange={event => setEmail(event.target.value)} />
          <button type="submit" disabled={busy || !email.trim()} className="press c-primary course-entry-tile">
            {product === 'course' ? ui.emailSend : 'שלחו לי קישור לכניסה או להרשמה'}
          </button>
        </form>
      )}
      {error && <p role="alert" className="course-entry-error">{error}</p>}

      <details className="course-entry-other">
        <summary>{isBagrut ? 'כניסה עם סיסמה' : ui.other}</summary>
        {!isBagrut && (
          <form onSubmit={familyLogin} className="course-entry-form">
            <label htmlFor="child-name">שם הילד</label>
            <input id="child-name" name="childName" required className="course-entry-input" />
            <label htmlFor="family-code">קוד משפחה</label>
            <input id="family-code" name="code" dir="ltr" inputMode="numeric" pattern="[0-9]{3}" maxLength={3}
              required className="course-entry-input" />
            <button type="submit" disabled={busy} className="press c-light course-entry-tile">כניסה עם קוד משפחה</button>
          </form>
        )}
        <form onSubmit={passwordLogin} className="course-entry-form">
          <label htmlFor="password-email">אימייל</label>
          <input id="password-email" name="email" type="email" dir="ltr" autoComplete="username"
            required defaultValue={email} className="course-entry-input" />
          <label htmlFor="account-password">סיסמה</label>
          <input id="account-password" name="password" type="password" dir="ltr" autoComplete="current-password"
            required className="course-entry-input" />
          <button type="submit" disabled={busy} className="press c-light course-entry-tile">כניסה עם סיסמה</button>
        </form>
        {otherError && <p role="alert" className="course-entry-error">{otherError}</p>}
      </details>
    </EntryShell>
  )
}

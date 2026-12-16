import type { ReactNode } from 'react'
import '@/app/course/course.css'

export default function EntryShell({ kid, title, subtitle, children, footer }: {
  kid: string
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <main className="course course-entry" dir="rtl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/course/blocki-logo.svg" alt="blocki" className="course-entry-logo" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={kid} alt="" className="course-entry-kid pop bob" />
      <section className="course-entry-card">
        <header className="course-entry-heading">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>
        {children}
      </section>
      {footer && <nav aria-label="אפשרויות כניסה" className="course-entry-footer">{footer}</nav>}
    </main>
  )
}

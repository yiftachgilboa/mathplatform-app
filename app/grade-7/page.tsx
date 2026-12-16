import type { Metadata } from 'next'
import GradeSeven from './GradeSeven'
import '@/app/course/course.css'
import './grade-seven.css'

export const metadata: Metadata = {
  title: 'מתמטיקה לכיתה ז׳ | MathPlatform',
  description: 'מפת נושאים במתמטיקה לכיתה ז׳ ותרגול מודרך במערכת צירים.',
}

export default function GradeSevenPage() {
  return <GradeSeven />
}

import type { Metadata } from 'next'
import GradeEight from './GradeEight'
import '@/app/course/course.css'
import '../grade-7/grade-seven.css'
import './grade-eight.css'

export const metadata: Metadata = {
  title: 'מתמטיקה לכיתה ח׳ | MathPlatform',
  description: 'מפת נושאים במתמטיקה לכיתה ח׳ ותרגול מודרך באלגברה, מספרים וגאומטריה.',
}

export default function GradeEightPage() {
  return <GradeEight />
}

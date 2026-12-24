import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BankQuestion } from '@/lib/worlds/questions'
import { getWorld } from '@/lib/worlds/content'
import { Banks } from './Banks'
import './questions.css'

/** זמני: כל המאגרים לצפייה ולניסיון, לפי סדר המפה. השרטוטים: /worlds-test/figures. בלי כניסה ובלי שמירה. להסיר לפני השקה. */
export default function QuestionsTestPage() {
  const dir = join(process.cwd(), 'public', 'practices', 'questions')
  const files = new Set(readdirSync(dir))
  const banks = getWorld(2)!.stations.filter(s => files.has(`${s.id}.json`))
    .map(s => ({ topic: s.id, name: s.name, questions: JSON.parse(readFileSync(join(dir, `${s.id}.json`), 'utf8')).questions as BankQuestion[] }))
  return <Banks banks={banks} />
}

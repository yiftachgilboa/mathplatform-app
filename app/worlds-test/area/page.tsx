import { redirect } from 'next/navigation'

/** זמני: קישור קצר ל״ישר המספרים״ בתוך /worlds-test. ‎?reset=1 עובר הלאה. להסיר לפני השקה. */
export default async function AreaTestPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  redirect('/worlds-test?area=g2-area-line' + ('reset' in await searchParams ? '&reset=1' : ''))
}

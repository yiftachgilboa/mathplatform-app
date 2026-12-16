import { redirect } from 'next/navigation'

export function GET(request: Request) {
  redirect('/games/math-decimals-quest-001' + new URL(request.url).search)
}

export const productPaths = {
  course: '/course',
  games: '/games',
  bagrut: '/bagrut',
} as const

export type Product = keyof typeof productPaths

export const productLabels: Record<Product, string> = {
  course: 'קורס קידודו',
  games: 'משחקים ב־MathPlatform',
  bagrut: 'הכנה לבגרות',
}

export const LAST_PRODUCT_COOKIE = 'kidodo_last_product'

export function productForDestination(destination: string): Product | undefined {
  const path = destination.split(/[?#]/, 1)[0]
  if (path === '/bagrut' || path.startsWith('/bagrut/')) return 'bagrut'
  if (path === '/course' || path.startsWith('/course/')) return 'course'
  if (path === '/games' || path === '/select-child' || path.startsWith('/child/') || path.startsWith('/play/')) return 'games'
}

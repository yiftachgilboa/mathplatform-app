// סיפור המסגרת, קונספט (docs/course/story-plan.md): קומיקס חי בתוך חלון המשחקים (practices/story.html), בארבעה חלקים:
// open — כניסה ראשונה, ואחריה יד ליד החנות · mission — חזרה מהחנות ויציאה למשימה הראשונה · path — אחרי בדיקת הידע: ארבעת האתגרים של כל אבן · stone — אחרי מבחן שעבר: האבן, והעולם הבא.
// כל חלק נגמר בפורטל אל המפה, ונטען מוסתר שלב לפני שצריך אותו. בינתיים רק בעמוד הבדיקה.
import type { FirstItem } from '@/lib/shop/config'
import type { Course } from './content'
import { currentLessonIndex } from './progress'
import { worldOf } from './path'

/** ה״שלב״ של הסיפור בחלון הפעילות (לא שלב של שיעור) */
export const STORY = 8
export const STORY_ID = 'story'
const STORY_PAGE = '/practices/story.html'
export type StoryPart = 'open' | 'mission' | 'path' | 'stone'
/** path: האבן של השיעור הראשון (stone: ראו stonePage) */
export function storyPage(part: StoryPart, stone?: { key: string; icon?: string; n: number }, more?: Record<string, string>) {
  const q = new URLSearchParams({ part, ...(stone ? { key: stone.key, icon: stone.icon ?? '', n: String(stone.n) } : {}), ...more })
  return `${STORY_PAGE}?${q}`
}
/**
 * האבן של השיעור שעכשיו הסתיים (mastered כולל אותו): הרקע הוא העולם של השיעור הבא, והוא גם בוחר מה קורה (EPISODES ב-story.html).
 * מי שלמד לא לפי הסדר מקבל נוסח קצר, כדי שחלק מהעלילה לא יחזור פעמיים. אחרי האבן האחרונה אין עולם הבא: null
 */
export function stonePage(course: Course, lessonId: string, mastered: string[]): { page: string; sky: string } | null {
  const at = course.lessons.findIndex(l => l.id === lessonId), l = course.lessons[at], n = mastered.length
  if (!l || n >= course.lessons.length) return null
  const i = currentLessonIndex(course, { done: {}, mastered, accuracy: {}, testScore: {} }), next = course.lessons[i], world = worldOf(next.id)
  const page = storyPage('stone', { key: l.key, icon: l.icon, n }, { to: next.id, world: JSON.stringify(world), full: i === at + 1 && n === i ? '1' : '0' })
  return { page, sky: THEME_SKY[world.theme] ?? THEME_SKY.day }
}
/** הפתיחה לילד שכבר באמצע הקורס: בלי החנות והמשימה הראשונה, נגמרת כשאפרור נכנס לפורטל */
export const KNOWN_PAGE = storyPage('open', undefined, { known: '1' })
export const FIRST_ITEM: FirstItem = { slot: 'hat', kind: 'wizard' }
/** מה הדמות אומרת ליד החנות, אחרי הפורטל */
export const SHOP_LINE = 'הנה החנות. בואו נשיג חפץ קסום.'
/** צבע השמיים (sky האמצעי של הערכה ב-art/lowpoly.js), עד שהסרטון מצויר: לפי העולם אחרי אבן, ולפי השעה בשאר החלקים */
const THEME_SKY: Record<string, string> = { day: '#bfe8ec', sunset: '#c45a6e', noir: '#2c3260', desert: '#9fd6c6', spider: '#7c3a78', ice: '#bfe8ec', space: '#161040' }
export const STORY_SKY: Record<StoryPart, string> = { open: THEME_SKY.day, mission: THEME_SKY.sunset, path: THEME_SKY.noir, stone: THEME_SKY.day }
/** הסיפור פתוח לילדים (24.12.2026, יפתח). false = רק בעמוד הבדיקה, והכניסה לקורס כמו לפני הסיפור */
export const STORY_LIVE = true

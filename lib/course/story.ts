// סיפור המסגרת, קונספט (docs/course/story-plan.md): קומיקס חי בתוך חלון המשחקים (practices/story.html), בארבעה חלקים:
// open — כניסה ראשונה, ואחריה יד ליד החנות · mission — חזרה מהחנות ויציאה למשימה הראשונה · path — אחרי בדיקת הידע: ארבעת האתגרים של כל אבן · stone — אחרי מבחן שעבר: האבן, והעולם הבא.
// כל חלק נגמר בפורטל אל המפה, ונטען מוסתר שלב לפני שצריך אותו. בינתיים רק בעמוד הבדיקה.
import type { FirstItem } from '@/lib/shop/config'

/** ה״שלב״ של הסיפור בחלון הפעילות (לא שלב של שיעור) */
export const STORY = 8
export const STORY_ID = 'story'
const STORY_PAGE = '/practices/story.html'
export type StoryPart = 'open' | 'mission' | 'path' | 'stone'
/** path: האבן של השיעור הראשון · stone: האבן של השיעור שעכשיו הסתיים, ו-n = כמה אבנים יש איתה */
export function storyPage(part: StoryPart, stone?: { key: string; icon?: string; n: number }) {
  const q = new URLSearchParams({ part, ...(stone ? { key: stone.key, icon: stone.icon ?? '', n: String(stone.n) } : {}) })
  return `${STORY_PAGE}?${q}`
}
export const FIRST_ITEM: FirstItem = { slot: 'hat', kind: 'wizard' }
/** מה הדמות אומרת ליד החנות, אחרי הפורטל */
export const SHOP_LINE = 'הנה החנות. בואו נשיג חפץ קסום.'
/** צבע השמיים של כל חלק (בוקר, שקיעה, לילה), עד שהסרטון מצויר */
export const STORY_SKY: Record<StoryPart, string> = { open: '#bfe8ec', mission: '#c45a6e', path: '#2c3260', stone: '#bfe8ec' }
/** הסיפור פתוח לילדים? כל עוד לא, הכניסה לאפליקציה טוענת אותו מראש רק בדרך לעמוד הבדיקה */
export const STORY_LIVE = false

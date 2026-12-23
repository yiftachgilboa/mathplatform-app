// סיפור המסגרת, קונספט (docs/course/story-plan.md): קומיקס חי בתוך חלון המשחקים (practices/story.html), בשלושה חלקים:
// open — כניסה ראשונה, ואחריה יד ליד החנות · mission — חזרה מהחנות ויציאה למשימה הראשונה · stone — אחרי מבחן שעבר: האבן, והעולם הבא.
// כל חלק נגמר בפורטל אל המפה. בינתיים רק בעמוד הבדיקה.
import type { FirstItem } from '@/lib/shop/config'

/** ה״שלב״ של הסיפור בחלון הפעילות (לא שלב של שיעור) */
export const STORY = 8
export const STORY_ID = 'story'
const STORY_PAGE = '/practices/story.html'
export type StoryPart = 'open' | 'mission' | 'stone'
/** stone: האבן של השיעור שעכשיו הסתיים, ו-n = כמה אבנים יש איתה */
export function storyPage(part: StoryPart, stone?: { key: string; icon?: string; n: number }) {
  const q = new URLSearchParams({ part, ...(stone ? { key: stone.key, icon: stone.icon ?? '', n: String(stone.n) } : {}) })
  return `${STORY_PAGE}?${q}`
}
export const FIRST_ITEM: FirstItem = { slot: 'hat', kind: 'wizard' }
/** מה הדמות אומרת ליד החנות, אחרי הפורטל */
export const SHOP_LINE = 'הנה החנות. בואו נשיג חפץ קסום.'

// סיפור המסגרת, קונספט (docs/course/story-plan.md): המסך הראשון הוא עמוד בתוך חלון המשחקים (practices/story.html).
// בסופו פורטל אל המפה, ושם יד ליד החנות: החפץ הראשון. בינתיים רק בעמוד הבדיקה.
import type { FirstItem } from '@/lib/shop/config'

/** ה״שלב״ של הסיפור בחלון הפעילות (לא שלב של שיעור) */
export const STORY = 8
export const STORY_ID = 'story'
export const STORY_PAGE = '/practices/story.html'
export const FIRST_ITEM: FirstItem = { slot: 'hat', kind: 'wizard' }
/** מה הדמות אומרת ליד החנות, אחרי הפורטל */
export const SHOP_LINE = 'הנה החנות. בואו נשיג חפץ קסום.'

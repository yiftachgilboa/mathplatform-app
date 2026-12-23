// סיפור המסגרת (docs/course/story-plan.md): פתיחה (0), פרק אחרי כל אבן (1–11) וסיום (12).
// הפרק נקבע לפי מספר האבנים שהונחו, ולא לפי שם השיעור; רק משפט המעבר תלוי בשיעור הבא.
import wizards from '@/content/story/wizards.json'
import worlds from '@/content/story/worlds.json'
import type { MapSave } from './path'
import type { Slot } from '@/lib/shop/config'

export type StoryScene = { aphror?: { at: string; pose: string; expression: string }; twoYaaras?: boolean; kotz?: boolean }
export type Chapter = { title: string; lines: string[]; ask: string; options: { text: string; reply: string }[]; ending?: string[]; scene: StoryScene }

export const STORY = wizards
export const CHAPTERS: Chapter[] = wizards.chapters
export const FIRST_ITEM = wizards.firstItem as { slot: Slot; kind: string }

/** הפרק שמחכה לילד, או null. ילד שכבר באמצע הקורס רואה קודם את הפתיחה */
export function storyDue(map: MapSave | null, stones: number): number | null {
  if (!map) return null
  if (!map.story || map.story.seen < 0) return 0
  const n = Math.min(stones, CHAPTERS.length - 1)
  return n > map.story.seen ? n : null
}
/** הפרק נראה (גם אם נסגר ב-X). אחרי הפתיחה ממשיכים מהאבן הבאה, בלי הפרקים שכבר עברו */
export function storySeen(map: MapSave, chapter: number, stones: number): MapSave {
  return { ...map, story: { ...map.story, track: STORY.track, seen: chapter === 0 ? stones : chapter } }
}
export function storyPick(map: MapSave, chapter: number, option: number): MapSave {
  return { ...map, story: { track: STORY.track, seen: map.story?.seen ?? -1, picks: { ...map.story?.picks, [chapter]: option } } }
}
/** מה שנאמר אחרי הבחירה: המעבר לעולם הבא, ובסוף הקורס — הסיום. אחרי הפתיחה אין */
export function storyTail(chapter: number, nextLesson: string | undefined): string[] {
  const c = CHAPTERS[chapter]
  if (c.ending) return c.ending
  const line = chapter > 0 && nextLesson ? (worlds as Record<string, string>)[nextLesson] : undefined
  return line ? [line] : []
}

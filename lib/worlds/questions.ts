// מנוע השאלות והשרטוטים (public/practices/kidodo-questions.js, kidodo-figures.js) לעמודי Next. המשחקים טוענים את אותם קבצים ב-<script>.
import engine from '@/public/practices/kidodo-questions.js'
import figures from '@/public/practices/kidodo-figures.js'

/** הסוגים והשדות: docs/worlds/figures.md */
export type Figure = { type: string; unit?: string } & Record<string, unknown>
/** תשובה: מספר, מילים או שרטוט קטן */
export type Choice = string | number | Figure
/** שאלה כמו שהיא כתובה במאגר */
export type BankQuestion = { id: string; level: number }
/** שאלה עם מספרים, מוכנה להצגה */
export type Question = { id: string; level: number; text: string; say?: string; choices: Choice[]; answer: Choice; unit: string; hint?: string; explain?: { text: string; figure?: Figure }[]; figure?: Figure }

export const makeQuestion = engine.make as unknown as (q: BankQuestion, rnd?: () => number) => Question
export const speech = engine.speech as unknown as (text: string) => SpeechSynthesisUtterance
export const textParts = engine.parts as unknown as (text: string) => { s: string; ltr?: boolean }[]
export const figureSvg = figures.svg as unknown as (f: Figure, size?: 'answer' | 'step') => string

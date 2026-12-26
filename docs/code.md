# קוד — מבנה, ארכיטקטורה ותמונות

קוראים לפני שינוי בעמוד, ב-API או ברכיב, ולפני הוספת תמונה או תיקייה. טבלאות וכניסה: [`platform.md`](platform.md).

## מחסנית ותיקיות

Next.js 16 (App Router, TypeScript) · Supabase (DB + Auth) · Vercel (פריסה בכל push ל-`master`).

- `app/` — העמודים; `app/api/` — השרת; `app/games/<id>/` — משחקי SDK (הארט הפנימי ב-`assets/`).
- `components/course/`, `lib/course/` — הקורס; `lib/shop/` — ארנק וחנות.
- `content/` — כל התוכן (`courses/kidodo-g1.json`, `shop/`, `stories/`, `bagrut/`).
- `practices/` ו-`art/lowpoly.js` — מקור; `public/practices/` ו-`public/art/lowpoly.js` נוצרים מ-`npm run build-practices` ולא נערכים ביד (חוץ מ-`kidodo-practice.js` ו-`kidodo-exercises.js`, שהם המקור).
- `public/art/games/` — רקעים; `public/art/backgrounds/` — בעיקר גיבוי (`bg_treasure.jpg` בשימוש ב-`surprise-coins-001`).
- `supabase/migrations/` — המיגרציות.

## כללים

- `page.tsx` = **Server Component בלבד** — רק data fetching + redirects
- Supabase בצד שרת: `createServerClient` מ-`@supabase/ssr`
- משתנה סביבה לשירות: `SUPABASE_SECRET_KEY` (לא `SUPABASE_SERVICE_ROLE_KEY`)
- בדיקת session → redirect ל-`/login` אם אין
- בדיקת ownership (parent_id) → redirect ל-`/select-child` אם לא תואם
- `Math.random()` ב-Server Components גורם ל-hydration error — להעביר ל-`useEffect`
- Next.js 16: פרמטרי route הם `Promise` — `{ params }: { params: Promise<{ id: string }> }` + `await params`
- ארט פנימי של משחק (דמויות, אובייקטים) — שמור ב-`app/games/[game-id]/assets/` ומיובא עם `import`.
- כל תמונות הרקע (דשבורד ומשחקים) — שמור ב-`public/art/games/`.
- רקע מסך דשבורד — נקבע לפי `bg_image` של השיעור הנבחר (`/art/games/[bg_image]`). fallback: `/art/games/bg-magical-forest.jpg`. מעבר: fade 1.2s עם שתי שכבות מונחות. כרטיסיות וכרטיס הפתעה — glassmorphism שקוף.
- רקעים: jpg עד 1920px ועד ~300KB; ארט פנימי: webp. תמונות וצלילים נשמרים יום במכשיר (`headers` ב-`next.config.ts`) — קובץ שהוחלף וצריך להתעדכן מיד מקבל שם חדש.
- תיקייה סטטית חדשה ב-`public/` ← להוסיף ל-`matcher` ב-`proxy.ts`, אחרת כל קובץ בה עובר בדיקת התחברות.

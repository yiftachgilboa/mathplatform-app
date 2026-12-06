'use client'
import { getCourse, avatarImg } from '@/lib/course/content'
import { SHOP } from '@/lib/shop/config'
import MapCourse from '@/components/course/MapCourse'

/**
 * זמני — עמוד בדיקה של עמוד הילד (המפה) בלי כניסה: ההתקדמות בזיכרון הדף, המפה במכשיר, בלי שרת.
 * ההתנסויות והמשחקים אמיתיים (childId=map-test). להסיר לפני השקה.
 */
export default function MapTestPage() {
  const course = getCourse('kidodo-g1')!
  return (
    <MapCourse test course={course} childId="map-test" childName="בודק" avatar={avatarImg(course, null)}
      initialState={{ done: {}, mastered: [], accuracy: {}, testScore: {} }}
      initialShop={{ coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true }} />
  )
}

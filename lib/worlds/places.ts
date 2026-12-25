// המקומות במפה (ה3, ה19): כל ארבעה נושאים הם מקום אחר. כיתה ב׳ משתמשת בשבעת השונים ביותר (World.places), והשאר מחכים לכיתות הבאות. נתונים בלבד, והציור ב-components/worlds/placeArt.ts.
// להחליף מקום או סדר: משנים כאן, והמפה, האזור והזירה של הקרב מתחלפים יחד.

/** חומר של הספרייה (LP.mat). [ערכה, חומר] = חומר מערכת צבע אחרת */
export type Mat = string | [theme: string, name: string]
/** חומר ומקום לאורך הגוונים שלו: 0 הכהה ביותר */
export type Tone = [mat: Mat, at: number]
/** עצם מהספרייה (LP.make) או מ-placeArt.ts. h = הגובה במפה, הילד הוא 62 */
export type Thing = { mk: string; h: number; o?: Record<string, unknown>; mat?: Mat }
/** מחסום: נחל עם גשר, גדר, או שורה צפופה של עצמים. near = ליד המעבר, נמוך, כדי שיראו מי עומד בו */
export type Block = { as: 'river'; mat?: Mat } | { as: 'fence' } | { as: 'line'; near: Thing; far: Thing }

export type Place = {
  id: string
  name: string
  /** ערכת הצבע של העצמים (LP.themes) */
  theme: string
  ground: Tone
  shadow: string
  path: { top: Tone; edge: Tone; made: 'stones' | 'planks' }
  tall: Thing[]
  /** באשכולות: פרחים, שיחים, פטריות */
  bunch: Thing[]
  /** אחד לבד, בשולי הצמחייה */
  low: Thing[]
  /** כמה מהמקום הפנוי מתמלא, 0 עד 1 */
  dense: number
  landmark: Thing
  /** עוד ציוני דרך בתוך האזור, לסירוגין עם landmark */
  sights: Thing[]
  blocks: Block[]
  /** הזירה של הקרב (WORLDS ב-practices/magicduel.html) */
  arena: string
}

const DARK = '#1d2a10', BLUE = '#1d4566', NIGHT = '#0b0d20', PLUM = '#2a0f2a'
const line = (near: Thing, far: Thing = near): Block => ({ as: 'line', near, far })
const RIVER: Block = { as: 'river' }, FENCE: Block = { as: 'fence' }

const PLACES: Record<string, Place> = {
  meadow: {
    id: 'meadow', name: 'אחו', theme: 'day', ground: ['grass', 1.7], shadow: DARK, arena: 'meadow', dense: .5,
    path: { top: ['sandstoneLight', 2], edge: ['sandstone', .8], made: 'stones' },
    tall: [{ mk: 'tree', h: 80, o: { kind: 'round', detail: 0 }, mat: 'leaf' }, { mk: 'tree', h: 84, o: { kind: 'tall', detail: 0 }, mat: 'leafTeal' }],
    bunch: [{ mk: 'flower', h: 20 }, { mk: 'bush', h: 24, mat: 'pine' }], low: [{ mk: 'stump', h: 16 }],
    landmark: { mk: 'house', h: 92, o: { roof: 'red' } },
    sights: [{ mk: 'well', h: 62 }, { mk: 'mushroomHouse', h: 80 }],
    blocks: [FENCE, RIVER, line({ mk: 'bush', h: 32, mat: 'pine' }, { mk: 'tree', h: 78, o: { kind: 'round', detail: 0 }, mat: 'leafTeal' })],
  },
  desert: {
    id: 'desert', name: 'מדבר', theme: 'desert', ground: ['grass', 2], shadow: '#5a2450', arena: 'desert', dense: .12,
    path: { top: ['brick', 1.5], edge: ['brick', .3], made: 'stones' },
    tall: [{ mk: 'cactus', h: 72 }], bunch: [{ mk: 'rock', h: 13, mat: 'stone' }], low: [{ mk: 'cactus', h: 30, o: { arms: 0 } }],
    landmark: { mk: 'stepTemple', h: 88, o: { plinth: false, palms: .5 } },
    sights: [{ mk: 'ruin', h: 70 }, { mk: 'well', h: 62 }],
    blocks: [line({ mk: 'rock', h: 32, mat: 'stone' }, { mk: 'rock', h: 46, mat: 'stone' }), line({ mk: 'cactus', h: 34, o: { arms: 1 } }, { mk: 'cactus', h: 72, o: { arms: 2 } }), RIVER],
  },
  snow: {
    id: 'snow', name: 'שלג', theme: 'ice', ground: ['snow', 1.55], shadow: BLUE, arena: 'snow', dense: .5,
    path: { top: ['stone', 1.7], edge: ['stone', .5], made: 'stones' },
    tall: [{ mk: 'pine', h: 82, mat: 'ice' }, { mk: 'pine', h: 82 }], bunch: [{ mk: 'bush', h: 20, mat: 'snow' }], low: [{ mk: 'rock', h: 16, mat: 'ice' }],
    landmark: { mk: 'igloo', h: 72 },
    sights: [{ mk: 'house', h: 84, o: { roof: 'blue' } }, { mk: 'pond', h: 40 }],
    blocks: [line({ mk: 'iceBlock', h: 32 }, { mk: 'iceBlock', h: 42 }), line({ mk: 'bush', h: 30, mat: 'snow' }, { mk: 'pine', h: 80 }), RIVER],
  },
  city: {
    id: 'city', name: 'עיר בלילה', theme: 'noir', ground: ['grass', 1.1], shadow: NIGHT, arena: 'city', dense: .42,
    path: { top: ['plaster', 1.1], edge: ['stone', .6], made: 'stones' },
    tall: [{ mk: 'pine', h: 78, mat: 'leafTeal' }, { mk: 'pine', h: 82 }], bunch: [{ mk: 'bush', h: 22, mat: 'leaf' }], low: [{ mk: 'lamp', h: 58 }],
    landmark: { mk: 'officeTower', h: 122, o: { mat: 'towerBlue', windows: 'windowLight', top: 'antenna' } },
    sights: [{ mk: 'skyscraper', h: 112 }, { mk: 'well', h: 62 }],
    blocks: [line({ mk: 'brickBlock', h: 32 }, { mk: 'brickBlock', h: 44 }), RIVER, line({ mk: 'bush', h: 32, mat: 'leaf' }, { mk: 'pine', h: 78, mat: 'leafTeal' })],
  },
  beach: {
    id: 'beach', name: 'חוף', theme: 'day', ground: ['sandstoneLight', 2.3], shadow: '#6b4a30', arena: 'beach', dense: .34,
    path: { top: ['wood', 1.6], edge: ['wood', .2], made: 'planks' },
    tall: [{ mk: 'palm', h: 88 }], bunch: [{ mk: 'rock', h: 13, mat: 'coral' }, { mk: 'bush', h: 20, mat: 'leaf' }], low: [{ mk: 'pond', h: 26 }],
    landmark: { mk: 'bay', h: 96 },
    sights: [{ mk: 'mooring', h: 70 }, { mk: 'ruin', h: 66 }],
    blocks: [RIVER, line({ mk: 'rock', h: 32, mat: 'sandstone' }, { mk: 'palm', h: 88 }), line({ mk: 'crate', h: 32 }, { mk: 'crate', h: 42 })],
  },
  forest: {
    id: 'forest', name: 'יער אורנים', theme: 'day', ground: ['leafTeal', 1.35], shadow: '#0f2a22', arena: 'forest', dense: .62,
    path: { top: ['sandstoneLight', 1.6], edge: ['trunk', .6], made: 'stones' },
    tall: [{ mk: 'pine', h: 88 }, { mk: 'pine', h: 92, mat: 'leaf' }], bunch: [{ mk: 'toadstool', h: 18, mat: 'mushroom' }, { mk: 'bush', h: 22, mat: 'pine' }], low: [{ mk: 'stump', h: 18 }, { mk: 'log', h: 20 }],
    landmark: { mk: 'stumpHouse', h: 88 },
    sights: [{ mk: 'well', h: 62 }, { mk: 'lilyPond', h: 40 }],
    blocks: [line({ mk: 'rock', h: 32 }, { mk: 'rock', h: 44 }), line({ mk: 'bush', h: 32, mat: 'pine' }, { mk: 'pine', h: 84 }), RIVER, FENCE],
  },
  autumn: {
    id: 'autumn', name: 'סתיו', theme: 'day', ground: ['autumn', 1.9], shadow: '#4a1a10', arena: 'autumn', dense: .5,
    path: { top: ['marbleWarm', 1.6], edge: ['trunk', .4], made: 'stones' },
    tall: [{ mk: 'tree', h: 82, o: { kind: 'round', detail: 0 }, mat: 'leafYellow' }, { mk: 'tree', h: 84, o: { kind: 'tall', detail: 0 }, mat: 'roofRed' }],
    bunch: [{ mk: 'toadstool', h: 20, mat: 'mushroom' }], low: [{ mk: 'log', h: 20 }, { mk: 'stump', h: 18 }],
    landmark: { mk: 'mushroomHouse', h: 88 },
    sights: [{ mk: 'stumpHouse', h: 84 }, { mk: 'well', h: 62 }],
    blocks: [line({ mk: 'toadstool', h: 36, mat: 'mushroom' }, { mk: 'toadstool', h: 62, mat: 'mushroom' }), FENCE, line({ mk: 'bush', h: 32, mat: 'leafYellow' }, { mk: 'tree', h: 80, o: { kind: 'round', detail: 0 }, mat: 'leafYellow' })],
  },
  crystal: {
    id: 'crystal', name: 'גבישים', theme: 'spider', ground: ['leafTeal', 1.6], shadow: '#16081f', arena: 'crystal', dense: .2,
    path: { top: [['space', 'crystal'], 2.3], edge: [['space', 'crystal'], .6], made: 'stones' },
    tall: [{ mk: 'shard', h: 74, mat: 'crystal' }], bunch: [{ mk: 'toadstool', h: 20, mat: 'glowcap' }, { mk: 'shard', h: 20, mat: ['space', 'crystal'] }], low: [{ mk: 'rock', h: 18, mat: 'stone' }],
    landmark: { mk: 'skyscraper', h: 112, o: { mat: 'violet' } },
    sights: [{ mk: 'ruin', h: 70 }, { mk: 'mushroomHouse', h: 84 }],
    blocks: [line({ mk: 'shard', h: 36, mat: 'crystal' }, { mk: 'shard', h: 66, mat: 'crystal' }), { as: 'river', mat: ['space', 'crystal'] }, line({ mk: 'toadstool', h: 34, mat: 'glowcap' }, { mk: 'toadstool', h: 56, mat: 'glowcap' })],
  },
  savanna: {
    id: 'savanna', name: 'ערבה', theme: 'desert', ground: [['day', 'leafYellow'], 2.35], shadow: '#4a3a10', arena: 'savanna', dense: .34,
    path: { top: ['earth', 2], edge: ['earth', .6], made: 'stones' },
    tall: [{ mk: 'tree', h: 78, o: { kind: 'umbrella', detail: 0 }, mat: 'pine' }], bunch: [{ mk: 'flower', h: 22, mat: 'coral' }, { mk: 'bush', h: 20, mat: 'pine' }], low: [{ mk: 'log', h: 20 }],
    landmark: { mk: 'ruin', h: 76 },
    sights: [{ mk: 'pond', h: 44 }, { mk: 'well', h: 62 }],
    blocks: [FENCE, line({ mk: 'rock', h: 32, mat: 'stone' }, { mk: 'rock', h: 46, mat: 'stone' }), line({ mk: 'bush', h: 32, mat: 'pine' }, { mk: 'tree', h: 78, o: { kind: 'umbrella', detail: 0 }, mat: 'pine' })],
  },
  icelake: {
    id: 'icelake', name: 'אגם קפוא', theme: 'ice', ground: ['stone', 2.25], shadow: BLUE, arena: 'icelake', dense: .28,
    path: { top: ['snow', 2.4], edge: ['stone', 1], made: 'stones' },
    tall: [{ mk: 'shard', h: 72, mat: 'ice' }, { mk: 'pine', h: 80 }], bunch: [{ mk: 'shard', h: 20, mat: 'ice' }], low: [{ mk: 'pond', h: 26 }],
    landmark: { mk: 'tallTower', h: 116, o: { style: 'twist', mat: 'ice' } },
    sights: [{ mk: 'igloo', h: 70 }, { mk: 'ruin', h: 66 }],
    blocks: [line({ mk: 'shard', h: 36, mat: 'ice' }, { mk: 'shard', h: 66, mat: 'ice' }), RIVER, line({ mk: 'iceBlock', h: 32 }, { mk: 'iceBlock', h: 42 })],
  },
  volcano: {
    id: 'volcano', name: 'הר געש', theme: 'day', ground: ['stone', 1.05], shadow: '#14100e', arena: 'volcano', dense: .22,
    path: { top: ['masonry', 2.4], edge: ['stoneDark', .4], made: 'stones' },
    tall: [{ mk: 'tree', h: 80, o: { kind: 'bare' } }, { mk: 'shard', h: 58, mat: 'fire' }], bunch: [{ mk: 'shard', h: 18, mat: 'fire' }, { mk: 'rock', h: 13, mat: 'masonry' }], low: [{ mk: 'rock', h: 20, mat: 'masonry' }],
    landmark: { mk: 'vent', h: 88 },
    sights: [{ mk: 'ruin', h: 70 }, { mk: 'crater', h: 40 }],
    blocks: [{ as: 'river', mat: 'fire' }, line({ mk: 'rock', h: 32, mat: 'masonry' }, { mk: 'rock', h: 46, mat: 'masonry' }), line({ mk: 'shard', h: 34, mat: 'fire' }, { mk: 'shard', h: 60, mat: 'fire' })],
  },
  swamp: {
    id: 'swamp', name: 'ביצה', theme: 'day', ground: ['swamp', 1.5], shadow: '#16240c', arena: 'swamp', dense: .44,
    path: { top: ['woodEnd', 1.5], edge: ['wood', .4], made: 'planks' },
    tall: [{ mk: 'tree', h: 84, o: { kind: 'branches', detail: 0 }, mat: 'leafTeal' }], bunch: [{ mk: 'toadstool', h: 20, mat: 'violet' }, { mk: 'bush', h: 22, mat: 'leafTeal' }], low: [{ mk: 'lilyPond', h: 28 }, { mk: 'log', h: 20 }],
    landmark: { mk: 'mooring', h: 84 },
    sights: [{ mk: 'stumpHouse', h: 84 }, { mk: 'lilyPond', h: 40 }],
    blocks: [RIVER, line({ mk: 'bush', h: 32, mat: 'leafTeal' }, { mk: 'tree', h: 82, o: { kind: 'branches', detail: 0 }, mat: 'leafTeal' }), line({ mk: 'toadstool', h: 34, mat: 'violet' }, { mk: 'toadstool', h: 56, mat: 'violet' })],
  },
  sunset: {
    id: 'sunset', name: 'שקיעה', theme: 'sunset', ground: ['grass', 2.3], shadow: PLUM, arena: 'sunset', dense: .46,
    path: { top: ['plaster', 2.4], edge: ['stone', .8], made: 'stones' },
    tall: [{ mk: 'tree', h: 84, o: { kind: 'tall', detail: 0 }, mat: 'leafTeal' }, { mk: 'pine', h: 84 }], bunch: [{ mk: 'flower', h: 20 }, { mk: 'bush', h: 22, mat: 'leafYellow' }], low: [{ mk: 'stump', h: 16 }],
    landmark: { mk: 'tower', h: 118 },
    sights: [{ mk: 'house', h: 84 }, { mk: 'well', h: 62 }],
    blocks: [FENCE, line({ mk: 'bush', h: 32, mat: 'leafTeal' }, { mk: 'pine', h: 82 }), RIVER],
  },
  space: {
    id: 'space', name: 'חלל', theme: 'space', ground: ['grass', 1.35], shadow: '#05040f', arena: 'space', dense: .11,
    path: { top: ['teal', 2.2], edge: ['earth', .6], made: 'planks' },
    tall: [{ mk: 'shard', h: 70, mat: 'crystal' }], bunch: [{ mk: 'rock', h: 13, mat: 'stone' }, { mk: 'shard', h: 18, mat: 'crystal' }], low: [{ mk: 'crater', h: 22 }],
    landmark: { mk: 'ufo', h: 80 },
    sights: [{ mk: 'satellite', h: 70 }, { mk: 'crater', h: 40 }],
    blocks: [line({ mk: 'shard', h: 36, mat: 'crystal' }, { mk: 'shard', h: 64, mat: 'crystal' }), line({ mk: 'rock', h: 32, mat: 'stone' }, { mk: 'rock', h: 46, mat: 'stone' }), { as: 'river', mat: 'crystal' }],
  },
}

const FLAT = new Set(['pond', 'lilyPond', 'crater'])
export const isFlat = (t: Thing) => FLAT.has(t.mk)
/** הרוחב ביחס לגובה, בערך: מה שצריך כדי לבחור מקום בלי לצייר קודם */
const WIDE: Record<string, number> = {
  tree: .85, pine: .5, cactus: .6, palm: .95, shard: .8, lamp: .35, rock: 1.5, bush: 1.5, flower: 1, toadstool: 1.1, stump: 1.3, log: 3, pond: 3.4, lilyPond: 3.4, crater: 3.4,
  house: 1.5, stepTemple: 1.5, igloo: 1.8, officeTower: .6, bay: 1.7, stumpHouse: 1.1, mushroomHouse: 1.1, skyscraper: .6, ruin: 1.7, tallTower: .4, vent: 1.4, mooring: 1.7, tower: .5, ufo: 1.2, well: .7, satellite: .7,
}
export const widthOf = (t: Thing) => t.h * WIDE[t.mk]

export const getPlace = (id: string): Place => PLACES[id]
/** כמה נושאים בכל מקום */
export const EACH = 4
/** @param route המקומות לפי סדר המפה (World.places) */
export const placeOf = (route: string[], area: number): Place => PLACES[route[Math.floor(area / EACH) % route.length]]

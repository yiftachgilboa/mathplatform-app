import { CoinIcon } from '@/components/course/ShopArt'

/** כמה משלמים בלי לקרוא: מטבע אחד, שניים או שלושה */
export const Coins = ({ n }: { n: number }) => <span className="a-coins">{Array.from({ length: n }, (_, i) => <CoinIcon key={i} size={20} />)}</span>

import type { PosterDay, PosterInput } from './poster'
import type { GeoPoint } from './types'

/** 影片的時間軸（不碰畫布、不碰資料庫，方便測試） */

export interface FrameState {
  /** 畫到第幾天（可以有小數：2.5＝第 3 天畫一半） */
  progress: number
  /** 標題的透明度（開場淡入） */
  titleAlpha: number
  /** 地名（影片最後才出現） */
  names: boolean
  numbers: { km: number; places: number; photos: number; expense: number; steps: number }
  /** 左上角的「Day 2 · 花蓮」 */
  chip: { text: string; color: string } | null
  /** 正在彈出的照片（plan.photos 的第幾張）；phase 0→1：彈出、停留、縮回；sec＝這張總共幾秒 */
  photo: { index: number; phase: number; sec: number } | null
  /** 已經播過的照片（plan.photos 的第幾張），在地圖上留小圓圖 */
  shown: number[]
}

/** 開場、結尾定格的秒數 */
export const INTRO = 1.5
export const OUTRO = 3
/**
 * 自動判斷：每張照片「定住不動」幾秒（預設；畫面上可以選 PHOTO_SEC_CHOICES）、每天畫路線多久、最長幾秒。
 * 2026-12-04 使用者覺得 1.2 秒一張、一天 1.5 秒太快 → 一天 3 秒；之後又說照片停留抓 1.5 秒、再改 0.75 秒
 */
export const AUTO_PHOTO_SEC = 0.75
export const PHOTO_SEC_CHOICES = [0.75, 1.5, 3] as const
/** 照片前後的動畫：一個地點的第一張先從地圖飛出來、每張滑開翻頁、最後一張縮回地圖（不算在定住的秒數裡） */
export const PHOTO_IN = 0.45
export const PHOTO_TURN = 0.6
export const PHOTO_OUT = 0.45
export const AUTO_DAY_SEC = 3
export const AUTO_MAX_SEC = 600
export const AUTO_MIN_SEC = 10
/** 固定長度時：照片最多占畫路線時間的幾成、每張至少／最多停幾秒 */
const FIXED_PHOTO_SHARE = 0.6
const FIXED_PHOTO_MIN = 1
const FIXED_PHOTO_MAX = 1.5

export interface VideoPlan {
  duration: number
  /** 要放進影片的照片：原本清單的第幾張、第幾天（照時間排好）、在那天路線上的位置（0～1，沒有地點＝null） */
  /** first／last：這個地點的第一張、最後一張（同一個地方拍的好幾張一張接一張翻） */
  photos: { src: number; day: number; at: number | null; first: boolean; last: boolean }[]
  /** 每張照片定住不動的秒數（前後的動畫另外算，見 photoSlot） */
  photoSec: number
  /** 每天畫路線的秒數（不含照片） */
  daySec: number
}

/** 每張照片在影片裡總共占幾秒：定住的秒數＋飛出來／翻頁／縮回的動畫 */
export function photoSlot(plan: Pick<VideoPlan, 'photos' | 'photoSec'>, k: number): number {
  const ph = plan.photos[k]
  return plan.photoSec + PHOTO_TURN + (ph.first ? PHOTO_IN : 0) + (ph.last ? PHOTO_OUT : 0)
}

/** 同一個地方拍的照片分成一組（照時間排好，跟前一張同一個地方＝同一組） */
export function placeGroups(photos: { day: number; loc: GeoPoint | null }[]): number[] {
  const out: number[] = []
  photos.forEach((ph, i) => out.push(i > 0 && samePlace(photos[i - 1], ph) ? out[i - 1] : i))
  return out
}

/** 從 n 個裡平均挑 k 個（留頭尾） */
export function pickEvenly(n: number, k: number): number[] {
  if (k >= n) return Array.from({ length: n }, (_, i) => i)
  if (k <= 0) return []
  if (k === 1) return [0]
  return Array.from({ length: k }, (_, i) => Math.round((i * (n - 1)) / (k - 1)))
}

/**
 * 決定影片長度與要放的照片。
 * photoDays：每張照片是第幾天（照時間排好）。length＝'auto' 時依照片張數決定長度（最長 600 秒）。
 * at：每張照片在那天路線上的位置（photoFractions 算的），路線畫到那裡才停下來放照片。
 */
export function planVideo(
  nDays: number,
  photoDays: number[],
  length: number | 'auto',
  opts: { photoSec?: number; at?: (number | null)[]; group?: number[] } = {},
): VideoPlan {
  const days = Math.max(1, nDays)
  const pick = (idx: number[]) => {
    // 挑出來的照片裡，前後同一組（同一天、同一個地方）就接著翻
    const same = (a: number | undefined, b: number | undefined) =>
      a != null && b != null && photoDays[a] === photoDays[b] && opts.group != null && opts.group[a] === opts.group[b]
    return idx.map((i, k) => ({ src: i, day: photoDays[i], at: opts.at?.[i] ?? null, first: !same(idx[k - 1], i), last: !same(i, idx[k + 1]) }))
  }
  const extras = (photos: VideoPlan['photos']) => photos.reduce((sum, _, k) => sum + photoSlot({ photos, photoSec: 0 }, k), 0)
  const maxExtra = PHOTO_IN + PHOTO_TURN + PHOTO_OUT
  if (length === 'auto') {
    const per = opts.photoSec ?? AUTO_PHOTO_SEC
    const fixed = INTRO + OUTRO + days * AUTO_DAY_SEC
    const room = Math.max(0, Math.floor((AUTO_MAX_SEC - fixed) / (per + maxExtra)))
    const photos = pick(pickEvenly(photoDays.length, room))
    const photoTime = photos.length * per + extras(photos)
    const duration = Math.min(AUTO_MAX_SEC, Math.max(AUTO_MIN_SEC, fixed + photoTime))
    // 太短時拉長畫路線的時間補到 10 秒
    const daySec = (duration - INTRO - OUTRO - photoTime) / days
    return { duration, photos, photoSec: per, daySec }
  }
  const avail = Math.max(1, length - INTRO - OUTRO)
  const budget = photoDays.length ? avail * FIXED_PHOTO_SHARE : 0
  const photos = pick(pickEvenly(photoDays.length, Math.floor(budget / (FIXED_PHOTO_MIN + maxExtra))))
  const photoSec = photos.length ? Math.min(FIXED_PHOTO_MAX, (budget - extras(photos)) / photos.length) : 0
  return {
    duration: length,
    photos,
    photoSec,
    daySec: (avail - photos.length * photoSec - extras(photos)) / days,
  }
}

/**
 * 每張照片在那天路線上的位置（照路線長度的 0～1）：找路線上離拍照地點最近的地方。
 * 同一天的照片照時間排，位置只往前不往回（同一個地方經過兩次時，不會跳回早上那次）。
 * 沒有地點、或那天沒有路線＝null（影片裡平均排在那天的路線中間）。
 */
/** 同一個地方拍的（同一天、相距 100 m 內）：影片裡一張接一張翻頁，中間不收回地圖 */
export const SAME_PLACE_M = 100
export function samePlace(a: { day: number; loc: GeoPoint | null } | undefined, b: { day: number; loc: GeoPoint | null } | undefined): boolean {
  if (!a || !b || a.day !== b.day || !a.loc || !b.loc) return false
  const k = Math.cos((a.loc.lat * Math.PI) / 180)
  const dx = (b.loc.lng - a.loc.lng) * k * 111_320
  const dy = (b.loc.lat - a.loc.lat) * 111_320
  return Math.hypot(dx, dy) <= SAME_PLACE_M
}

export function photoFractions(routes: GeoPoint[][], photos: { day: number; loc: GeoPoint | null }[]): (number | null)[] {
  const prepared = routes.map((r) => {
    if (r.length < 2) return null
    const k = Math.cos((r[0].lat * Math.PI) / 180)
    const xy = r.map((q) => [q.lng * k, q.lat] as const)
    const cum = [0]
    for (let i = 1; i < xy.length; i++) cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]))
    const total = cum[cum.length - 1]
    return total > 0 ? { k, xy, cum, total } : null
  })
  const last = new Map<number, number>()
  const out: (number | null)[] = []
  photos.forEach((ph, idx) => {
    out.push(fraction(ph, idx))
  })
  return out
  function fraction({ day, loc }: { day: number; loc: GeoPoint | null }, idx: number): number | null {
    const r = prepared[day]
    if (!r || !loc) return null
    // 跟上一張同一個地方：停在同一點（翻頁中間不畫路線）
    if (idx > 0 && samePlace(photos[idx - 1], photos[idx]) && out[idx - 1] != null) return out[idx - 1]
    const px = loc.lng * r.k
    const py = loc.lat
    const from = (last.get(day) ?? 0) * r.total
    let best = Infinity
    let bestAt = from
    for (let i = 1; i < r.xy.length; i++) {
      if (r.cum[i] < from) continue
      const [ax, ay] = r.xy[i - 1]
      const [bx, by] = r.xy[i]
      const dx = bx - ax
      const dy = by - ay
      const len2 = dx * dx + dy * dy
      let u = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0
      u = Math.max(0, Math.min(1, u))
      let along = r.cum[i - 1] + u * (r.cum[i] - r.cum[i - 1])
      if (along < from) {
        along = from
        u = (from - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1)
      }
      const d = Math.hypot(ax + dx * u - px, ay + dy * u - py)
      if (d < best) {
        best = d
        bestAt = along
      }
    }
    const f = Math.min(1, bestAt / r.total)
    last.set(day, f)
    return f
  }
}

type Seg = { t0: number; t1: number } & ({ kind: 'draw'; day: number; f0: number; f1: number } | { kind: 'photo'; day: number; index: number })

/**
 * 把計畫排成一段一段：每天的路線畫到照片拍的地方就停住、彈出照片，再接著畫（路線速度一天之內固定）。
 * 沒有位置的照片平均排在前後兩張之間。
 */
function schedule(nDays: number, plan: VideoPlan): Seg[] {
  const segs: Seg[] = []
  let t = INTRO
  for (let d = 0; d < nDays; d++) {
    const mine = plan.photos.map((p, i) => ({ ...p, i })).filter((p) => p.day === d)
    // 每張照片停在路線的哪裡：有位置用位置，沒有就在前後有位置的照片之間平均排；只往前不往回
    const stops: number[] = []
    for (let k = 0; k < mine.length; k++) {
      const prev = k ? stops[k - 1] : 0
      let f = mine[k].at
      if (f == null) {
        let j = k + 1
        while (j < mine.length && mine[j].at == null) j++
        const next = j < mine.length ? Math.max(prev, mine[j].at!) : 1
        f = prev + (next - prev) / (j - k + 1)
      }
      stops.push(Math.max(prev, Math.min(1, f)))
    }
    let f0 = 0
    const draw = (f1: number) => {
      const dt = plan.daySec * (f1 - f0)
      if (dt > 1e-6) {
        segs.push({ kind: 'draw', day: d, f0, f1, t0: t, t1: t + dt })
        t += dt
      }
      f0 = f1
    }
    for (let k = 0; k < mine.length; k++) {
      draw(stops[k])
      const len = photoSlot(plan, mine[k].i)
      segs.push({ kind: 'photo', day: d, index: mine[k].i, t0: t, t1: t + len })
      t += len
    }
    draw(1)
  }
  return segs
}

const cache = new WeakMap<VideoPlan, Seg[]>()

/** 影片第 t 秒的畫面（第三個參數給秒數＝沒有照片、平均畫完每天） */
export function videoFrameAt(p: { input: PosterInput; days: { day: PosterDay }[] }, t: number, planOrDuration: VideoPlan | number): FrameState {
  const { input } = p
  const n = p.days.length
  const plan: VideoPlan =
    typeof planOrDuration === 'number'
      ? { duration: planOrDuration, photos: [], photoSec: 0, daySec: (planOrDuration - INTRO - OUTRO) / Math.max(1, n) }
      : planOrDuration
  let segs = cache.get(plan)
  if (!segs) {
    segs = schedule(n, plan)
    cache.set(plan, segs)
  }
  const drawEnd = plan.duration - OUTRO
  const done = t >= drawEnd
  let progress = t <= INTRO ? 0 : n
  let photo: FrameState['photo'] = null
  const shown: number[] = []
  if (!done && t > INTRO) {
    for (const s of segs) {
      if (t >= s.t1) {
        if (s.kind === 'photo') shown.push(s.index)
        continue
      }
      if (s.kind === 'draw') progress = s.day + s.f0 + ((t - s.t0) / (s.t1 - s.t0)) * (s.f1 - s.f0)
      else {
        progress = s.day + segs.filter((x) => x.kind === 'draw' && x.day === s.day && x.t1 <= s.t0).reduce((m, x) => Math.max(m, (x as { f1: number }).f1), 0)
        photo = { index: s.index, phase: (t - s.t0) / (s.t1 - s.t0), sec: s.t1 - s.t0 }
      }
      break
    }
  } else if (done) {
    plan.photos.forEach((_, i) => shown.push(i))
  }
  if (n === 0) progress = 0
  // 數字跟著畫到的天數往上加
  const whole = Math.floor(progress)
  const frac = progress - whole
  const sum = (key: 'km' | 'photos' | 'expense' | 'steps') => {
    let v = 0
    p.days.forEach((d, i) => {
      const x = d.day[key] ?? 0
      if (i < whole) v += x
      else if (i === whole) v += x * frac
    })
    return v
  }
  const numbers = done
    ? input.stats
    : {
        km: Math.round(sum('km')),
        places: n ? (input.stats.places * progress) / n : 0,
        photos: sum('photos'),
        expense: sum('expense'),
        steps: sum('steps'),
      }
  const current = p.days[Math.min(n - 1, whole)]?.day
  return {
    progress,
    titleAlpha: Math.min(1, t / 0.8),
    names: done && input.showNames,
    numbers,
    chip: !done && progress > 0 && current?.label ? { text: current.label, color: current.color } : null,
    photo,
    shown,
  }
}

/** 預估影片檔案大小（位元組）：照片多的影片畫面變化多，比較大 */
export function estimateVideoBytes(plan: VideoPlan, bitsPerSec: number): number {
  const photoTime = plan.photos.reduce((sum, _, k) => sum + photoSlot(plan, k), 0)
  const still = plan.duration - photoTime
  // 地圖幾乎不動的部分約 0.6 Mbps；照片彈出、換張的部分約用到上限的一半
  return Math.round((still * 600_000 + photoTime * bitsPerSec * 0.5) / 8)
}

/** 影片的位元率：長影片降一點，檔案不會太大 */
export function videoBitrate(duration: number): number {
  return duration > 60 ? 4_000_000 : 8_000_000
}

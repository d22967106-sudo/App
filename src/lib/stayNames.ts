import { useEffect, useState } from 'react'
import { getAllPlaces, getMeta, setMeta } from './db'
import { distanceM } from './geo'
import { reverseGeocode } from './geocode'
import type { Stay } from './stays'
import type { Entry, Place } from './types'

/**
 * 停留地點的名稱，依序找：
 *   1. 當天在附近記的帳（記過的店名、或紀錄的地名；一筆只給最近的一個停留）
 *   2. 記住去過的店
 *   3. 之前查過的地名（存在手機上）
 *   4. 上網查地名（Nominatim，每秒 1 次）
 */

const NEAR_M = 150
const CACHE_KEY = 'stay.names'

const cellKey = (s: { lat: number; lng: number }) => `${s.lat.toFixed(3)},${s.lng.toFixed(3)}`

/**
 * 用手機上的資料替停留取名。
 * 一筆紀錄只替「一個」停留取名：150 m 內最近的那個（時間差超過 30 分鐘的停留扣分）。
 * 以前是 150 m 內的停留全部套用，家就在店旁邊時會出現「惠群 → 惠群」（2026-12-26 使用者截圖）。
 */
export function namesFromLocal(stays: Stay[], entries: Entry[], places: Place[]): Record<string, string> {
  const out: Record<string, string> = {}
  const bestD: Record<string, number> = {}
  for (const e of entries) {
    if (!e.location) continue
    const name = (e.placeId && e.title.trim()) || e.location.name
    if (!name) continue
    let pick: { s: Stay; d: number; score: number } | null = null
    for (const s of stays) {
      const d = distanceM(s, e.location)
      if (d > NEAR_M) continue
      const gap = e.time < s.start ? s.start - e.time : e.time > s.end ? e.time - s.end : 0
      const score = d + (gap > 30 * 60_000 ? 60 : 0)
      if (!pick || score < pick.score) pick = { s, d, score }
    }
    if (pick && (bestD[pick.s.id] == null || pick.d < bestD[pick.s.id])) {
      out[pick.s.id] = name
      bestD[pick.s.id] = pick.d
    }
  }
  // 還沒名字的：記住去過的店（100 m 內最近的）；當天已經用在別的停留的名字不再用（避免「惠群 → 惠群」）
  const used = new Set(Object.values(out))
  // 只用在「像是去店裡」的停留：不是一天的開頭／結尾（多半是家或住宿）、不超過 3 小時、60 m 內
  // （以前 100 m 內都算，家附近的早餐店會把待在家叫成「Qburger」，2026-12-26 使用者截圖）
  for (const s of stays) {
    if (out[s.id]) continue
    if (s.fromDayStart || s.toDayEnd || s.end - s.start > 3 * 3600_000) continue
    let best: { name: string; d: number } | null = null
    for (const p of places) {
      if (used.has(p.name)) continue
      const d = distanceM(s, p)
      if (d <= 60 && (!best || d < best.d)) best = { name: p.name, d }
    }
    if (best) out[s.id] = best.name
  }
  return out
}

export function useStayNames(stays: Stay[], entries: Entry[] | undefined): Record<string, string> {
  const [names, setNames] = useState<Record<string, string>>({})
  const key = stays.map((s) => s.id).join('|')
  useEffect(() => {
    if (!stays.length || !entries) return
    let alive = true
    ;(async () => {
      const places = await getAllPlaces()
      const cache = (await getMeta<Record<string, string>>(CACHE_KEY)) ?? {}
      const local = namesFromLocal(stays, entries, places)
      const out: Record<string, string> = {}
      const missing: Stay[] = []
      for (const s of stays) {
        const n = local[s.id] ?? cache[cellKey(s)]
        if (n) out[s.id] = n
        else missing.push(s)
      }
      if (alive) setNames({ ...out })
      let changed = false
      for (const s of missing.slice(0, 10)) {
        if (!alive) break
        const r = await reverseGeocode(s)
        if (!r) break
        cache[cellKey(s)] = r.name
        out[s.id] = r.name
        changed = true
        if (alive) setNames({ ...out })
      }
      if (changed) await setMeta(CACHE_KEY, cache)
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, entries])
  return names
}

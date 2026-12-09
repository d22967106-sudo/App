import { Map as MlMap, setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { MAP_STYLES, type VectorStyle } from './mapStyles'
import type { GeoPoint } from './types'
import type { StyleSpec } from './vectorStyle'
import { PHOTO_IN, PHOTO_OUT, PHOTO_TURN, videoBitrate, videoFrameAt, type FrameState, type VideoPlan } from './posterTimeline'

export { videoFrameAt }

setWorkerUrl(maplibreWorkerUrl)

/**
 * 旅遊軌跡圖：用 canvas 畫出一張圖片（1080 寬，4:5 或 9:16）。
 * 版面照預覽圖「6 旅遊軌跡圖（簡潔版）」；底圖：
 *   tea＝奶茶淡色地圖（跟地圖首頁預設一樣的 OpenFreeMap 向量地圖，用 MapLibre 在畫面外畫好再貼上）
 *   osm＝淡色地圖（OSM 圖磚＋奶茶色蓋一層）
 *   none＝只有路線（前兩種都失敗時才會用到）
 */

export type PosterRatio = '4:5' | '9:16'
export type PosterBasemap = 'tea' | 'osm' | 'none'

export interface PosterDay {
  color: string
  dashed?: boolean
  route: GeoPoint[]
  landmark: (GeoPoint & { name: string }) | null
  /** 影片用：畫到這天時左上角顯示的字，例如「Day 2 · 花蓮」 */
  label?: string
  /** 影片用：這天的數字（畫到這天時往上加） */
  km?: number
  photos?: number
  expense?: number
  steps?: number
}

export interface PosterInput {
  name: string
  start: string
  end: string
  days: PosterDay[]
  stats: { km: number; places: number; photos: number; expense: number; steps: number }
  ratio: PosterRatio
  basemap: PosterBasemap
  showMoney: boolean
  showNames: boolean
  /** 地圖出處（OSM 授權要求公開分享時標示；只自己看可以關掉） */
  showCredit: boolean
}

const W = 1080
const PAD = 86
const BG = '#FBF6EF'
const MAP_BG = '#F1E6D8'
const TEXT = '#3A2618'
const TEXT_2 = '#7D6450'
const TEXT_BODY = '#4A3526'
const LINE = '#E5D3BF'
const FONT = "'Noto Sans TC', 'PingFang TC', -apple-system, system-ui, sans-serif"

const TILE = 256
const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`

function worldPx(p: GeoPoint, z: number): [number, number] {
  const scale = TILE * 2 ** z
  const x = ((p.lng + 180) / 360) * scale
  const s = Math.sin((p.lat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale
  return [x, y]
}

export function posterSize(ratio: PosterRatio): { w: number; h: number } {
  return { w: W, h: ratio === '9:16' ? 1920 : 1350 }
}

function formatRange(start: string, end: string): string {
  const s = start.replace(/-/g, '.')
  if (start === end) return s
  const e = end.slice(0, 4) === start.slice(0, 4) ? end.slice(5).replace('-', '.') : end.replace(/-/g, '.')
  return `${s} — ${e}`
}

function loadTile(z: number, x: number, y: number): Promise<HTMLImageElement | null> {
  const n = 2 ** z
  const wx = ((x % n) + n) % n
  if (y < 0 || y >= n) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const timer = setTimeout(() => resolve(null), 10000)
    img.onload = () => {
      clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(null)
    }
    img.src = TILE_URL(z, wx, y)
  })
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fmt(n: number): string {
  return n.toLocaleString('zh-TW', { maximumFractionDigits: n < 10 ? 1 : 0 })
}

const basemapOrder = (b: PosterBasemap): PosterBasemap[] => (b === 'tea' ? ['tea', 'osm', 'none'] : b === 'osm' ? ['osm', 'none'] : ['none'])

/** 依序試底圖（奶茶淡色 → 淡色地圖 → 只有路線），回傳準備好的畫布 */
async function prepareWithFallback(input: PosterInput): Promise<Prepared> {
  let lastError: unknown
  for (const basemap of basemapOrder(input.basemap)) {
    try {
      const p = await prepare({ ...input, basemap })
      // 圖磚伺服器不允許跨網域讀取時，canvas 會被「汙染」不能輸出：先試一次
      p.base.getContext('2d')!.getImageData(0, 0, 1, 1)
      return p
    } catch (e) {
      lastError = e
    }
  }
  throw lastError
}

/** 畫好的圖；used＝實際用的底圖（載入失敗會依序退到 osm、none） */
export async function renderPoster(input: PosterInput): Promise<{ blob: Blob; used: PosterBasemap }> {
  const p = await prepareWithFallback(input)
  drawFrame(p, finalFrame(p))
  const blob = await new Promise<Blob>((resolve, reject) => {
    try {
      p.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('無法產生圖片'))), 'image/png')
    } catch (e) {
      reject(e)
    }
  })
  return { blob, used: p.input.basemap }
}

/** 用 MapLibre 在畫面外畫一張奶茶淡色地圖（center、zoom 用 256 px 圖磚的算法） */
async function drawTeaMap(center: GeoPoint, z: number, w: number, h: number): Promise<HTMLCanvasElement> {
  const st = MAP_STYLES.find((m) => m.id === 'warm') as VectorStyle
  const res = await fetch(st.styleUrl)
  if (!res.ok) throw new Error(`style ${res.status}`)
  const spec = st.transform((await res.json()) as StyleSpec)
  const el = document.createElement('div')
  el.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;opacity:0;pointer-events:none;z-index:-1`
  document.body.appendChild(el)
  const map = new MlMap({
    container: el,
    style: spec as never,
    center: [center.lng, center.lat],
    // MapLibre 的圖磚是 512 px，所以縮放等級少 1
    zoom: z - 1,
    interactive: false,
    attributionControl: false,
    pixelRatio: 1,
    fadeDuration: 0,
    canvasContextAttributes: { preserveDrawingBuffer: true },
    localIdeographFontFamily: "'PingFang TC', 'Noto Sans TC', sans-serif",
  })
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('地圖載入逾時')), 20000)
      map.once('idle', () => {
        clearTimeout(timer)
        resolve()
      })
      map.on('error', (e) => {
        // 個別圖磚失敗不算，樣式本身失敗才放棄
        if (!(e as { tile?: unknown }).tile && !map.loaded()) {
          clearTimeout(timer)
          reject(e.error ?? new Error('地圖載入失敗'))
        }
      })
    })
    const out = document.createElement('canvas')
    out.width = w
    out.height = h
    out.getContext('2d')!.drawImage(map.getCanvas(), 0, 0, w, h)
    return out
  } finally {
    map.remove()
    el.remove()
  }
}

function unproject(x: number, y: number, z: number): GeoPoint {
  const scale = TILE * 2 ** z
  const lng = (x / scale) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / scale
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng }
}

// ── 準備：底圖畫一次，路線位置先算好 ──

interface ProjectedDay {
  day: PosterDay
  pts: [number, number][]
  /** 每一點累積的長度（畫一部分路線用） */
  cum: number[]
}

interface Prepared {
  input: PosterInput
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  titleSize: number
  titleBase: number
  mx: number
  my: number
  mw: number
  mh: number
  /** 地圖區塊的底（底圖或空白），每一格都先貼上它 */
  base: HTMLCanvasElement
  days: ProjectedDay[]
  start: [number, number] | null
  project: (p: GeoPoint) => [number, number]
}

async function prepare(input: PosterInput): Promise<Prepared> {
  await document.fonts?.ready
  const { w, h } = posterSize(input.ratio)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  let titleSize = 115
  ctx.font = `700 ${titleSize}px ${FONT}`
  while (ctx.measureText(input.name).width > w - PAD * 2 - 300 && titleSize > 56) {
    titleSize -= 4
    ctx.font = `700 ${titleSize}px ${FONT}`
  }
  const titleBase = PAD + 100
  const mx = PAD
  const my = titleBase + 44
  const mw = w - PAD * 2
  const mh = h - my - 250 - PAD

  const base = document.createElement('canvas')
  base.width = Math.round(mw)
  base.height = Math.round(mh)
  const bctx = base.getContext('2d')!
  bctx.fillStyle = MAP_BG
  bctx.fillRect(0, 0, mw, mh)

  const all = input.days.flatMap((d) => d.route)
  let project: (p: GeoPoint) => [number, number] = () => [mx + mw / 2, my + mh / 2]
  if (all.length) {
    const inner = 70
    let z = 17
    for (; z > 1; z -= 0.25) {
      const xs = all.map((p) => worldPx(p, z)[0])
      const ys = all.map((p) => worldPx(p, z)[1])
      if (Math.max(...xs) - Math.min(...xs) <= mw - inner * 2 && Math.max(...ys) - Math.min(...ys) <= mh - inner * 2) break
    }
    const pxs = all.map((p) => worldPx(p, z))
    const cx = (Math.min(...pxs.map((p) => p[0])) + Math.max(...pxs.map((p) => p[0]))) / 2
    const cy = (Math.min(...pxs.map((p) => p[1])) + Math.max(...pxs.map((p) => p[1]))) / 2
    const ox = mx + mw / 2 - cx
    const oy = my + mh / 2 - cy
    project = (p) => {
      const [x, y] = worldPx(p, z)
      return [x + ox, y + oy]
    }

    if (input.basemap === 'tea') {
      const img = await drawTeaMap(unproject(cx, cy, z), z, Math.round(mw), Math.round(mh))
      bctx.drawImage(img, 0, 0, mw, mh)
    } else if (input.basemap === 'osm') {
      const tz = Math.min(18, Math.ceil(z))
      const size = TILE * 2 ** (z - tz)
      const left = cx - mw / 2
      const top = cy - mh / 2
      const jobs: Promise<void>[] = []
      let loaded = 0
      for (let tx = Math.floor(left / size); tx <= Math.floor((left + mw) / size); tx++) {
        for (let ty = Math.floor(top / size); ty <= Math.floor((top + mh) / size); ty++) {
          jobs.push(
            loadTile(tz, tx, ty).then((img) => {
              if (!img) return
              bctx.drawImage(img, tx * size - left, ty * size - top, size + 0.5, size + 0.5)
              loaded++
            }),
          )
        }
      }
      await Promise.all(jobs)
      if (!loaded) throw new Error('地圖圖磚都載入失敗')
      // 奶茶色：先乘上米色，再蓋一層淡淡的底色
      bctx.globalCompositeOperation = 'multiply'
      bctx.fillStyle = '#F1E2CF'
      bctx.fillRect(0, 0, mw, mh)
      bctx.globalCompositeOperation = 'source-over'
      bctx.fillStyle = 'rgba(251, 246, 239, 0.45)'
      bctx.fillRect(0, 0, mw, mh)
    }
  }
  if (input.basemap !== 'none' && input.showCredit) {
    // 小而淡，但還讀得出來
    bctx.font = `400 15px ${FONT}`
    bctx.textAlign = 'right'
    bctx.fillStyle = 'rgba(125, 100, 80, 0.75)'
    bctx.fillText(input.basemap === 'tea' ? 'OpenFreeMap © OpenMapTiles © OpenStreetMap' : '© OpenStreetMap', mw - 14, mh - 12)
  }

  const days = input.days.map((day) => {
    const pts = day.route.map(project)
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    return { day, pts, cum }
  })
  return { input, canvas, ctx, w, h, titleSize, titleBase, mx, my, mw, mh, base, days, start: all.length ? project(all[0]) : null, project }
}

// ── 畫一格 ──

function finalFrame(p: Prepared): FrameState {
  return { progress: p.days.length, titleAlpha: 1, names: p.input.showNames, numbers: p.input.stats, chip: null, photo: null, shown: [] }
}

/** 影片裡的照片：大圖（彈出用，邊錄邊解碼）、地圖上的小圓圖、位置 */
interface Media {
  big: (HTMLCanvasElement | null)[]
  pins: (HTMLCanvasElement | null)[]
  locs: (GeoPoint | null)[]
  /** 相片紙下面的字（店名　日期時間），沒有就空白 */
  captions: string[]
  /** 跟前一張是同一個地方拍的（翻頁接著翻，不收回地圖） */
  same: boolean[]
}

const PIN = 64

function drawPhotos(p: Prepared, f: FrameState, m: Media) {
  const { ctx } = p
  // 播過的照片：在拍的地方留一個小圓圖
  for (const i of f.shown) {
    const pin = m.pins[i]
    const loc = m.locs[i]
    if (!pin || !loc) continue
    const [x, y] = p.project(loc)
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, PIN / 2 + 4, 0, Math.PI * 2)
    ctx.fillStyle = '#FFFFFF'
    ctx.shadowColor = 'rgba(58, 38, 24, 0.3)'
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.beginPath()
    ctx.arc(x, y, PIN / 2, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(pin, x - PIN / 2, y - PIN / 2, PIN, PIN)
    ctx.restore()
  }
  if (!f.photo) return
  const img = m.big[f.photo.index]
  if (!img) return
  drawPolaroid(p, f.photo, img, m)
}

// ── 照片：翻頁（2026-12-04 使用者：「在地圖按路徑移動，到有照片的地點圖片會像被翻頁一樣」；試過掛曆被吹走，使用者說回到翻頁、要絲滑）──
// 路線畫到拍照的地方 → 一頁相簿紙從那個點飛到畫面中間（封面寫地點、日期）→ 翻頁（turnStyle）露出相片紙；
// 同一個地方拍的好幾張：一張接一張翻過去，不收回；這個地方的最後一張停完縮回拍的地方變小圓圖。
// 相片紙照使用者給的參考圖：霧面米白紙、白邊下緣較寬、左下淡灰細字、柔和陰影，每頁微微歪一點。

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const easeIn = (x: number) => x * x * x

/** 第幾張照片歪幾度（固定，同一張每次錄都一樣） */
export function photoStyle(index: number): { tilt: number; side: 1 | -1 } {
  const tiltDeg = ((index * 37) % 7) - 3
  return { tilt: (tiltDeg * Math.PI) / 180, side: index % 2 ? 1 : -1 }
}

/** 相片紙的紙紋（只做一次） */
let paperTex: HTMLCanvasElement | null = null
function paperTexture(): HTMLCanvasElement {
  if (paperTex) return paperTex
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  const d = x.createImageData(256, 256)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (rnd() - 0.5) * 60
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v
    d.data[i + 3] = 255
  }
  x.putImageData(d, 0, 0)
  paperTex = c
  return c
}

/** 一頁的大小：寬度佔地圖約 8 成，太高就縮；照片裁成 4:5～5:4 */
function pageGeom(p: Prepared, img: HTMLCanvasElement | null) {
  const { mw, mh } = p
  const ratio = img ? Math.min(1.25, Math.max(0.8, img.width / img.height)) : 1
  let W = Math.min(mw * 0.8, 820)
  const side = () => W * 0.065
  const bottom = () => W * 0.2
  let fw = W - side() * 2
  let fh = fw / ratio
  const maxH = mh - 140
  if (fh + side() + bottom() > maxH) {
    const k = maxH / (fh + side() + bottom())
    W *= k
    fw *= k
    fh *= k
  }
  return { W, H: fh + side() + bottom(), fw, fh, side: side(), bottom: bottom(), ratio }
}

/** 紙（米白、紙紋、左上亮右下暗），以 (0,0) 為中心 */
function drawPaper(ctx: CanvasRenderingContext2D, W: number, H: number, color = '#FBFAF7') {
  ctx.fillStyle = color
  ctx.fillRect(-W / 2, -H / 2, W, H)
  ctx.save()
  ctx.globalAlpha *= 0.04
  ctx.fillStyle = ctx.createPattern(paperTexture(), 'repeat')!
  ctx.fillRect(-W / 2, -H / 2, W, H)
  ctx.restore()
  const light = ctx.createLinearGradient(-W / 2, -H / 2, W / 2, H / 2)
  light.addColorStop(0, 'rgba(255, 255, 255, 0.5)')
  light.addColorStop(1, 'rgba(120, 105, 90, 0.05)')
  ctx.fillStyle = light
  ctx.fillRect(-W / 2, -H / 2, W, H)
}

/** 一頁相片紙：照片（慢慢放大）＋下面的字 */
function drawPhotoPage(ctx: CanvasRenderingContext2D, g: ReturnType<typeof pageGeom>, img: HTMLCanvasElement, caption: string, zoom: number, pan: number) {
  drawPaper(ctx, g.W, g.H)
  const x0 = -g.W / 2 + g.side
  const y0 = -g.H / 2 + g.side
  const srcW = Math.min(img.width, img.height * g.ratio)
  const srcH = srcW / g.ratio
  const sw = srcW / zoom
  const sh = srcH / zoom
  const sx = Math.max(0, Math.min(img.width - sw, (img.width - sw) / 2 + pan * srcW))
  ctx.drawImage(img, sx, (img.height - sh) / 2, sw, sh, x0, y0, g.fw, g.fh)
  const gloss = ctx.createLinearGradient(x0, y0, x0 + g.fw, y0 + g.fh)
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.10)')
  gloss.addColorStop(0.5, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = gloss
  ctx.fillRect(x0, y0, g.fw, g.fh)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)'
  ctx.lineWidth = 2
  ctx.strokeRect(x0 + 1, y0 + 1, g.fw - 2, g.fh - 2)
  if (caption) {
    const size = Math.round(g.W * 0.036)
    ctx.fillStyle = 'rgba(95, 92, 88, 0.85)'
    ctx.font = `300 ${size}px ${FONT}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const ls = ctx as CanvasRenderingContext2D & { letterSpacing?: string }
    if ('letterSpacing' in ls) ls.letterSpacing = `${Math.round(size * 0.12)}px`
    let text = caption
    while (text.length > 2 && ctx.measureText(text).width > g.fw) text = text.slice(0, -2) + '…'
    ctx.fillText(text, x0 + 2, y0 + g.fh + g.bottom * 0.3)
    if ('letterSpacing' in ls) ls.letterSpacing = '0px'
  }
}

/** 封面頁：這個地方的名字和時間（從 caption「店名　12/3 14:20」拆出來） */
function drawCoverPage(ctx: CanvasRenderingContext2D, g: ReturnType<typeof pageGeom>, caption: string) {
  drawPaper(ctx, g.W, g.H, '#F4EEE3')
  const [place, when] = caption.includes('　') ? caption.split('　') : ['', caption]
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.strokeStyle = 'rgba(125, 100, 80, 0.35)'
  ctx.lineWidth = 2
  ctx.strokeRect(-g.W / 2 + g.side, -g.H / 2 + g.side, g.W - g.side * 2, g.H - g.side * 2)
  if (place) {
    let size = Math.round(g.W * 0.1)
    ctx.font = `700 ${size}px ${FONT}`
    while (size > 24 && ctx.measureText(place).width > g.W - g.side * 4) ctx.font = `700 ${(size -= 4)}px ${FONT}`
    ctx.fillStyle = TEXT
    ctx.fillText(place, 0, -g.H * 0.04)
  }
  if (when) {
    ctx.font = `400 ${Math.round(g.W * 0.045)}px ${FONT}`
    ctx.fillStyle = TEXT_2
    ctx.fillText(when, 0, place ? g.H * 0.08 : 0)
  }
}

/** 翻頁方式（2026-12-04 使用者要「比較絲滑的版本」，先做四種給使用者選） */
export type TurnStyle = 'corner' | 'book' | 'flip3d' | 'slide'
let turnStyle: TurnStyle = 'slide'
export function setTurnStyle(s: TurnStyle) {
  turnStyle = s
}

const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2

/** 上面那頁先畫到這張暫存畫布（3D 翻頁、滑走用），只留一張重複用 */
let topCanvas: HTMLCanvasElement | null = null
function renderTop(W: number, H: number, drawTop: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cw = Math.ceil(W)
  const ch = Math.ceil(H)
  if (!topCanvas) topCanvas = document.createElement('canvas')
  if (topCanvas.width !== cw || topCanvas.height !== ch) {
    topCanvas.width = cw
    topCanvas.height = ch
  }
  const c = topCanvas.getContext('2d')!
  c.setTransform(1, 0, 0, 1, cw / 2, ch / 2)
  c.clearRect(-cw / 2, -ch / 2, cw, ch)
  drawTop(c)
  return topCanvas
}

/**
 * 摺紙翻頁：上面那頁的一個點（角落或右緣）被拉往左邊，摺線＝「原位置 → 被拉到的位置」的中垂線；
 * 還沒翻起來的部分用半平面裁切，翻起來的部分鏡射過摺線畫成紙背（摺線處像圓弧的光影），底下露出下一頁。
 */
function foldTurn(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, from: [number, number], to: [number, number], drawTop: (c: CanvasRenderingContext2D) => void) {
  if (p >= 1) return
  const [cx, cy] = from
  const px = cx + (to[0] - cx) * p
  const py = cy + (to[1] - cy) * p
  const dx = px - cx
  const dy = py - cy
  const len = Math.hypot(dx, dy)
  if (len < 0.5) {
    drawTop(ctx)
    return
  }
  const nx = dx / len
  const ny = dy / len
  const mx = (cx + px) / 2
  const my = (cy + py) / 2
  const big = (W + H) * 4
  const halfPlane = (sign: 1 | -1) => {
    ctx.beginPath()
    const ax = mx - ny * big
    const ay = my + nx * big
    const bx = mx + ny * big
    const by = my - nx * big
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.lineTo(bx + sign * nx * big, by + sign * ny * big)
    ctx.lineTo(ax + sign * nx * big, ay + sign * ny * big)
    ctx.closePath()
  }
  const fade = Math.sin(Math.PI * Math.min(1, p * 1.15))
  // 1. 上面那頁還沒翻起來的部分（摺線旁邊一點點暗，像紙開始彎）
  ctx.save()
  ctx.beginPath()
  ctx.rect(-W / 2, -H / 2, W, H)
  ctx.clip()
  halfPlane(1)
  ctx.clip()
  drawTop(ctx)
  const bend = ctx.createLinearGradient(mx, my, mx + nx * 70, my + ny * 70)
  bend.addColorStop(0, `rgba(40, 28, 18, ${0.18 * fade})`)
  bend.addColorStop(1, 'rgba(40, 28, 18, 0)')
  ctx.fillStyle = bend
  ctx.fillRect(-big, -big, big * 2, big * 2)
  ctx.restore()
  // 2. 翻起來那塊投在底下那頁的陰影
  ctx.save()
  ctx.beginPath()
  ctx.rect(-W / 2, -H / 2, W, H)
  ctx.clip()
  halfPlane(-1)
  ctx.clip()
  const sh = ctx.createLinearGradient(mx, my, mx - nx * 120, my - ny * 120)
  sh.addColorStop(0, `rgba(30, 20, 12, ${0.4 * fade})`)
  sh.addColorStop(1, 'rgba(30, 20, 12, 0)')
  ctx.fillStyle = sh
  ctx.fillRect(-big, -big, big * 2, big * 2)
  ctx.restore()
  // 3. 紙背：鏡射過摺線
  const k = mx * nx + my * ny
  ctx.save()
  halfPlane(1)
  ctx.clip()
  ctx.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * k * nx, 2 * k * ny)
  ctx.beginPath()
  ctx.rect(-W / 2, -H / 2, W, H)
  ctx.clip()
  halfPlane(-1)
  ctx.clip()
  ctx.fillStyle = '#F1ECE3'
  ctx.fillRect(-W / 2, -H / 2, W, H)
  // 摺線處像圓弧：暗 → 亮帶 → 漸暗
  const reach = Math.min(W, H) * 0.7
  const bg = ctx.createLinearGradient(mx, my, mx - nx * reach, my - ny * reach)
  bg.addColorStop(0, 'rgba(110, 90, 70, 0.32)')
  bg.addColorStop(0.12, 'rgba(255, 255, 255, 0.45)')
  bg.addColorStop(0.35, 'rgba(255, 255, 255, 0.1)')
  bg.addColorStop(1, 'rgba(150, 130, 110, 0.18)')
  ctx.fillStyle = bg
  ctx.fillRect(-W / 2, -H / 2, W, H)
  ctx.restore()
}

/** 3D 翻頁：上面那頁繞左緣（書背）轉 180 度，直切成一條一條畫出透視，過 90 度看到紙背 */
function flip3d(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, drawTop: (c: CanvasRenderingContext2D) => void) {
  if (p >= 1) return
  const src = renderTop(W, H, drawTop)
  const th = p * Math.PI
  const cos = Math.cos(th)
  const sin = Math.sin(th)
  const F = W * 2.4
  const N = 48
  // 底下那頁被蓋住的陰影
  ctx.fillStyle = `rgba(30, 20, 12, ${0.3 * sin})`
  ctx.fillRect(-W / 2, -H / 2, W, H)
  ctx.save()
  ctx.translate(-W / 2, 0)
  for (let k = 0; k < N; k++) {
    const u0 = k / N
    const u1 = (k + 1) / N
    const k0 = F / (F - u0 * W * sin * 0.8)
    const k1 = F / (F - u1 * W * sin * 0.8)
    const x0 = u0 * W * cos * k0
    const x1 = u1 * W * cos * k1
    const left = Math.min(x0, x1)
    const w = Math.abs(x1 - x0) + 0.8
    const h0 = H * k0
    const h1 = H * k1
    const hm = (h0 + h1) / 2
    if (cos >= 0) {
      ctx.drawImage(src, u0 * src.width, 0, src.width / N + 0.5, src.height, left, -hm / 2, w, hm)
      ctx.fillStyle = `rgba(40, 28, 18, ${0.22 * sin * (0.5 + u0 / 2)})`
      ctx.fillRect(left, -hm / 2, w, hm)
    } else {
      const l = 236 - Math.round(16 * sin * (1 - u0))
      ctx.fillStyle = `rgb(${l}, ${l - 5}, ${l - 13})`
      ctx.fillRect(left, -hm / 2, w, hm)
    }
  }
  ctx.restore()
}

/** 滑走：上面那頁往左上滑出去、微微轉，底下那頁慢慢亮起來 */
function slideAway(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, drawTop: (c: CanvasRenderingContext2D) => void) {
  if (p >= 1) return
  // 直接沿一道弧滑走；底下暗度從 0 漸變，影子跟原本頁面一樣，第一格不會跳
  ctx.fillStyle = `rgba(30, 20, 12, ${0.18 * Math.sin(Math.PI * p)})`
  ctx.fillRect(-W / 2, -H / 2, W, H)
  ctx.save()
  ctx.translate(-W * 1.45 * p, -H * (0.1 * Math.sin(Math.PI * p * 0.5) + 0.04 * p))
  ctx.rotate(-0.13 * p * p)
  ctx.shadowColor = 'rgba(20, 14, 10, 0.22)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetX = 1
  ctx.shadowOffsetY = 3
  ctx.drawImage(renderTop(W, H, drawTop), -W / 2, -H / 2, W, H)
  ctx.restore()
}

function turnPage(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, drawTop: (c: CanvasRenderingContext2D) => void) {
  if (turnStyle === 'corner') foldTurn(ctx, W, H, p, [W / 2, H / 2], [-W * 1.65, -H * 0.75], drawTop)
  else if (turnStyle === 'book') {
    // 像書：右下偏下的地方被拉往左邊，翻的時候微微往上弧
    const lift = -H * 0.18 * Math.sin(Math.PI * p)
    foldTurn(ctx, W, H, p, [W / 2, H * 0.35], [-W * 1.55, H * 0.25 + lift], drawTop)
  } else if (turnStyle === 'flip3d') flip3d(ctx, W, H, p, drawTop)
  else slideAway(ctx, W, H, p, drawTop)
}

function drawPolaroid(p: Prepared, ph: { index: number; phase: number; sec: number }, img: HTMLCanvasElement, m: Media) {
  const { ctx, mx, my, mw, mh } = p
  const i = ph.index
  const T = Math.max(0.1, ph.sec)
  const t = ph.phase * T
  const first = !m.same[i]
  const last = !m.same[i + 1]
  // 動畫秒數固定（photoSlot 已經把它們加在定住的秒數外面）；太短時等比例縮
  const k0 = Math.min(1, T / ((first ? PHOTO_IN : 0) + PHOTO_TURN + (last ? PHOTO_OUT : 0) + 0.3))
  const flyT = first ? PHOTO_IN * k0 : 0
  const turnT = PHOTO_TURN * k0
  const outT = last ? PHOTO_OUT * k0 : 0
  // 同一個地方的第一張決定歪的角度，翻頁時整疊不動
  let g0 = i
  while (g0 > 0 && m.same[g0]) g0--
  const tilt = photoStyle(g0).tilt
  const caption = m.captions[i] ?? ''
  const g = pageGeom(p, img)
  const prevImg = !first ? m.big[i - 1] : null
  const loc = m.locs[i]
  const [ox, oy] = loc ? p.project(loc) : [mx + mw / 2, my + mh / 2]
  const cx0 = mx + mw / 2
  const cy0 = my + mh / 2

  let cx = cx0
  let cy = cy0
  let sc = 1
  let dim = 1
  let turn = 1
  if (first && t < flyT) {
    const k = easeOut(t / flyT)
    cx = ox + (cx0 - ox) * k
    cy = oy + (cy0 - oy) * k
    sc = 0.12 + 0.88 * k
    dim = k
    turn = 0
  } else if (t < flyT + turnT) {
    turn = (t - flyT) / turnT
  }
  if (last && t > T - outT) {
    const k = easeIn((t - (T - outT)) / outT)
    dim = 1 - k
    cx = cx0 + (ox - cx0) * k
    cy = cy0 + (oy - cy0) * k
    sc = 1 - 0.9 * k
  }
  // 照片翻開後就定住，不再慢慢放大或平移
  const zoom = 1
  const pan = 0

  ctx.save()
  ctx.fillStyle = `rgba(40, 30, 22, ${0.38 * dim})`
  ctx.fillRect(mx, my, mw, mh)
  ctx.translate(cx, cy)
  ctx.rotate(tilt * (last && t > T - outT ? dim : 1))
  ctx.scale(sc, sc)
  // 底下再墊一兩張紙的邊（像一疊相簿頁）
  ctx.fillStyle = '#EDE8DE'
  ctx.shadowColor = 'rgba(20, 14, 10, 0.3)'
  ctx.shadowBlur = 50
  ctx.shadowOffsetX = 8
  ctx.shadowOffsetY = 22
  ctx.save()
  ctx.rotate(0.025)
  ctx.fillRect(-g.W / 2 + 6, -g.H / 2 + 8, g.W, g.H)
  ctx.restore()
  ctx.shadowColor = 'rgba(20, 14, 10, 0.22)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetX = 1
  ctx.shadowOffsetY = 3
  ctx.fillStyle = '#FBFAF7'
  ctx.fillRect(-g.W / 2, -g.H / 2, g.W, g.H)
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  // 每一頁都跟這張一樣大，上一張照片頁也用這個大小畫
  const top = (c: CanvasRenderingContext2D) => {
    if (prevImg) drawPhotoPage(c, { ...g, ratio: pageGeom(p, prevImg).ratio }, prevImg, m.captions[i - 1] ?? '', 1, 0)
    else drawCoverPage(c, g, caption)
  }
  if (turn <= 0) top(ctx)
  else {
    drawPhotoPage(ctx, g, img, caption, zoom, pan)
    turnPage(ctx, g.W, g.H, easeInOutSine(turn), top)
  }
  ctx.restore()
}

/** 顏色太淺時字用深色 */
function textOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return 0.299 * r + 0.587 * g + 0.114 * b > 165 ? TEXT : '#FFFFFF'
}

function strokeRoute(ctx: CanvasRenderingContext2D, d: ProjectedDay, upto: number) {
  // upto：畫到這條路線長度的幾分之幾
  const total = d.cum[d.cum.length - 1]
  const limit = total * upto
  ctx.beginPath()
  ctx.moveTo(d.pts[0][0], d.pts[0][1])
  for (let i = 1; i < d.pts.length; i++) {
    if (d.cum[i] <= limit) ctx.lineTo(d.pts[i][0], d.pts[i][1])
    else {
      const seg = d.cum[i] - d.cum[i - 1]
      const k = seg ? (limit - d.cum[i - 1]) / seg : 0
      ctx.lineTo(d.pts[i - 1][0] + (d.pts[i][0] - d.pts[i - 1][0]) * k, d.pts[i - 1][1] + (d.pts[i][1] - d.pts[i - 1][1]) * k)
      break
    }
  }
}

function drawFrame(p: Prepared, f: FrameState, media?: Media) {
  const { ctx, input, w, h, mx, my, mw, mh, titleBase } = p
  ctx.save()
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, w, h)

  // ── 標題與日期 ──
  ctx.globalAlpha = f.titleAlpha
  ctx.fillStyle = TEXT
  ctx.textBaseline = 'alphabetic'
  ctx.font = `700 ${p.titleSize}px ${FONT}`
  ctx.fillText(input.name, PAD, titleBase)
  ctx.textAlign = 'right'
  ctx.fillStyle = TEXT_2
  ctx.font = `400 25px ${FONT}`
  ctx.fillText(formatRange(input.start, input.end), w - PAD, titleBase - 34)
  ctx.fillText(`${input.days.length} DAY${input.days.length > 1 ? 'S' : ''}`, w - PAD, titleBase)
  ctx.textAlign = 'left'
  ctx.globalAlpha = 1

  // ── 地圖 ──
  ctx.save()
  roundRect(ctx, mx, my, mw, mh, 28)
  ctx.clip()
  ctx.drawImage(p.base, mx, my, mw, mh)

  if (p.start) {
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (const pass of ['casing', 'line'] as const) {
      p.days.forEach((d, i) => {
        const upto = Math.max(0, Math.min(1, f.progress - i))
        if (upto <= 0 || d.pts.length < 2) return
        strokeRoute(ctx, d, upto)
        ctx.strokeStyle = pass === 'casing' ? (input.basemap !== 'none' ? '#FFFFFF' : BG) : d.day.color
        ctx.lineWidth = pass === 'casing' ? 14 : 7
        ctx.setLineDash(pass === 'line' && d.day.dashed ? [16, 14] : [])
        ctx.stroke()
        ctx.setLineDash([])
      })
    }

    // 起點
    ctx.beginPath()
    ctx.arc(p.start[0], p.start[1], 13, 0, Math.PI * 2)
    ctx.fillStyle = TEXT
    ctx.fill()

    // 地名
    if (f.names) {
      ctx.font = `400 24px ${FONT}`
      const placed: [number, number][] = [p.start]
      const names = new Set<string>()
      for (const { day: d } of p.days) {
        const lm = d.landmark
        if (!lm || names.has(lm.name)) continue
        const [x, y] = p.project(lm)
        if (placed.some(([px, py]) => Math.hypot(px - x, py - y) < 70)) continue
        placed.push([x, y])
        names.add(lm.name)
        ctx.beginPath()
        ctx.arc(x, y, 9, 0, Math.PI * 2)
        ctx.fillStyle = BG
        ctx.fill()
        ctx.lineWidth = 5
        ctx.strokeStyle = d.color
        ctx.stroke()
        const tw = ctx.measureText(lm.name).width
        const right = x + 18 + tw < mx + mw - 12
        ctx.textAlign = right ? 'left' : 'right'
        ctx.lineWidth = 6
        ctx.strokeStyle = input.basemap !== 'none' ? 'rgba(255,255,255,0.85)' : MAP_BG
        const lx = right ? x + 18 : x - 18
        ctx.strokeText(lm.name, lx, y - 10)
        ctx.fillStyle = TEXT_BODY
        ctx.fillText(lm.name, lx, y - 10)
        ctx.textAlign = 'left'
      }
    }

    if (media) drawPhotos(p, f, media)

    // 影片：左上角「Day 2 · 花蓮」
    if (f.chip) {
      ctx.font = `700 30px ${FONT}`
      const tw = ctx.measureText(f.chip.text).width
      ctx.fillStyle = f.chip.color
      roundRect(ctx, mx + 24, my + 24, tw + 44, 54, 27)
      ctx.fill()
      ctx.fillStyle = textOn(f.chip.color)
      ctx.fillText(f.chip.text, mx + 46, my + 62)
    }
  } else {
    ctx.fillStyle = TEXT_2
    ctx.font = `400 28px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('這段期間沒有軌跡', mx + mw / 2, my + mh / 2)
    ctx.textAlign = 'left'
  }
  ctx.restore()

  // ── 每天的顏色 ──
  const ly = my + mh + 56
  ctx.font = `400 23px ${FONT}`
  const shown = input.days.slice(0, 7)
  const slot = mw / Math.max(shown.length, 1)
  shown.forEach((d, i) => {
    const x = mx + slot * i
    if (d.dashed) {
      ctx.strokeStyle = d.color
      ctx.lineWidth = 7
      ctx.lineCap = 'butt'
      ctx.setLineDash([9, 6])
      ctx.beginPath()
      ctx.moveTo(x, ly - 7.5)
      ctx.lineTo(x + 32, ly - 7.5)
      ctx.stroke()
      ctx.setLineDash([])
    } else {
      ctx.fillStyle = d.color
      roundRect(ctx, x, ly - 11, 32, 7, 3.5)
      ctx.fill()
    }
    ctx.fillStyle = TEXT_BODY
    ctx.fillText(i === 6 && input.days.length > 7 ? `Day 7…${input.days.length}` : `Day ${i + 1}`, x + 42, ly - 1)
  })

  // ── 分隔線與數字 ──
  const dy = ly + 40
  ctx.fillStyle = LINE
  ctx.fillRect(mx, dy, mw, 2)
  const n = f.numbers
  const items: [string, string][] = [
    [fmt(n.km), '公里'],
    [fmt(Math.round(n.places)), '個地點'],
    [fmt(Math.round(n.photos)), '張照片'],
    input.showMoney ? [fmt(Math.round(n.expense)), '新台幣'] : [fmt(Math.round(n.steps)), '步'],
  ]
  const col = mw / 4
  items.forEach(([num, label], i) => {
    const x = mx + col * i
    ctx.fillStyle = TEXT
    ctx.font = `700 47px ${FONT}`
    ctx.fillText(num, x, dy + 86)
    ctx.fillStyle = TEXT_2
    ctx.font = `400 22px ${FONT}`
    ctx.fillText(label, x, dy + 124)
  })
  ctx.restore()
}

// ── 影片 ──

export interface VideoResult {
  blob: Blob
  /** 副檔名 mp4 或 webm */
  ext: string
  used: PosterBasemap
}

function pickMime(audio = false): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  const list = audio
    ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
    : ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
  for (const m of list) {
    if (MediaRecorder.isTypeSupported?.(m)) return m
  }
  return null
}

/** 這支手機能不能錄影 */
export function canRecordVideo(): boolean {
  return !!pickMime() && typeof HTMLCanvasElement.prototype.captureStream === 'function'
}

/** 影片裡的一張照片：顯示版（拿不到就縮圖）、縮圖、拍的地方 */
export interface VideoPhotoSrc {
  blob: Blob
  thumb: Blob | null
  loc: GeoPoint | null
  /** 相片紙下面的字，例如「小吃店　12/3 14:20」 */
  caption?: string
}

/** 照片解碼後縮到這個長邊（影片只有 1080 寬，不用留 2048） */
const BIG_EDGE = 1080

async function decode(blob: Blob, edge: number, square = false): Promise<HTMLCanvasElement | null> {
  try {
    const bmp = await createImageBitmap(blob)
    const c = document.createElement('canvas')
    if (square) {
      const side = Math.min(bmp.width, bmp.height)
      c.width = c.height = edge
      c.getContext('2d')!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, edge, edge)
    } else {
      const s = Math.min(1, edge / Math.max(bmp.width, bmp.height))
      c.width = Math.round(bmp.width * s)
      c.height = Math.round(bmp.height * s)
      const cx = c.getContext('2d')!
      cx.imageSmoothingQuality = 'high'
      cx.drawImage(bmp, 0, 0, c.width, c.height)
    }
    bmp.close()
    return c
  } catch {
    return null
  }
}

/**
 * 錄影片：準備好畫布後交給 onCanvas 放到畫面上（邊錄邊看；錄的時候畫布要在畫面上），
 * 用 requestAnimationFrame 一格一格畫，MediaRecorder 錄下 canvas 的畫面。
 * photos 跟 plan.photos 一一對應。大圖只先解碼快要播的幾張、播完就丟（照片多時手機記憶體才夠）。
 */
export async function recordVideo(
  input: PosterInput,
  plan: VideoPlan,
  photos: VideoPhotoSrc[],
  hooks: {
    onCanvas: (c: HTMLCanvasElement) => void
    onProgress: (sec: number) => void
    onPreparing?: (done: number, total: number) => void
    signal?: AbortSignal
    /** 配樂：ctx 要在使用者點按鈕時就建立（iPhone 才會出聲），buffer 是解碼好的音樂 */
    music?: { ctx: AudioContext; buffer: AudioBuffer; loopStart?: number }
  },
): Promise<VideoResult> {
  const music = hooks.music
  const mime = pickMime(!!music)
  if (!mime || typeof HTMLCanvasElement.prototype.captureStream !== 'function') throw new Error('這支手機的瀏覽器不支援錄影')
  const duration = plan.duration
  const p = await prepareWithFallback(input)
  // 地圖上的小圓圖先全部做好（很小，不佔記憶體）
  const media: Media = {
    big: photos.map(() => null),
    pins: [],
    locs: photos.map((x) => x.loc),
    captions: photos.map((x) => x.caption ?? ''),
    same: plan.photos.map((x) => !x.first),
  }
  for (let i = 0; i < photos.length; i++) {
    if (hooks.signal?.aborted) throw new DOMException('已取消', 'AbortError')
    media.pins.push(photos[i].loc ? await decode(photos[i].thumb ?? photos[i].blob, PIN * 2, true) : null)
    hooks.onPreparing?.(i + 1, photos.length)
  }
  const loading = new Set<number>()
  const ensure = (from: number) => {
    // 正在播與接下來 3 張解碼好；更早的丟掉
    for (let i = 0; i < photos.length; i++) {
      if (i < from - 1) media.big[i] = null
      else if (i <= from + 3 && !media.big[i] && !loading.has(i)) {
        loading.add(i)
        decode(photos[i].blob, BIG_EDGE).then((c) => {
          loading.delete(i)
          media.big[i] = c
        })
      }
    }
  }
  ensure(0)
  // 第一張先等它解碼好再開始錄
  for (let w = 0; w < 50 && photos.length && !media.big[0]; w++) await new Promise((r) => setTimeout(r, 100))
  drawFrame(p, videoFrameAt(p, 0, plan), media)
  hooks.onCanvas(p.canvas)
  // 錄影時螢幕不要自動關（不支援就算了）
  let wake: { release: () => Promise<void> } | null = null
  try {
    wake = await (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null
  } catch {
    /* 不支援 */
  }
  const stream = p.canvas.captureStream(30)
  // 配樂：音樂接到一條音軌，跟畫面一起錄（手機本身不出聲）；比影片短就重複播，頭尾淡入淡出
  let song: AudioBufferSourceNode | null = null
  if (music) {
    const { ctx, buffer, loopStart } = music
    if (ctx.state !== 'running') await ctx.resume().catch(() => {})
    const dest = ctx.createMediaStreamDestination()
    const g = ctx.createGain()
    song = ctx.createBufferSource()
    song.buffer = buffer
    song.loop = buffer.duration < duration
    if (song.loop && loopStart) {
      song.loopStart = loopStart
      song.loopEnd = buffer.duration
    }
    song.connect(g).connect(dest)
    const now = ctx.currentTime
    const fade = Math.min(2.5, duration / 4)
    g.gain.setValueAtTime(0, now)
    g.gain.linearRampToValueAtTime(1, now + 0.4)
    g.gain.setValueAtTime(1, now + duration - fade)
    g.gain.linearRampToValueAtTime(0, now + duration)
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr))
  }
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: videoBitrate(duration), ...(music ? { audioBitsPerSecond: 128_000 } : {}) })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()))
  recorder.start(1000)
  song?.start()
  await new Promise<void>((resolve, reject) => {
    const t0 = performance.now()
    let last = -1
    let lastPhoto = -1
    const tick = () => {
      if (hooks.signal?.aborted) return reject(new DOMException('已取消', 'AbortError'))
      const t = (performance.now() - t0) / 1000
      const f = videoFrameAt(p, Math.min(t, duration), plan)
      const cur = f.photo?.index ?? (f.shown.length ? f.shown[f.shown.length - 1] + 1 : 0)
      if (cur !== lastPhoto) {
        lastPhoto = cur
        ensure(cur)
      }
      drawFrame(p, f, media)
      const sec = Math.floor(t)
      if (sec !== last) {
        last = sec
        hooks.onProgress(Math.min(sec, duration))
      }
      if (t >= duration) resolve()
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }).finally(() => {
    if (recorder.state !== 'inactive') recorder.stop()
    try {
      song?.stop()
    } catch {
      /* 已經停了 */
    }
    stream.getTracks().forEach((tr) => tr.stop())
    wake?.release().catch(() => {})
  })
  await stopped
  const type = mime.split(';')[0]
  return { blob: new Blob(chunks, { type }), ext: type === 'video/mp4' ? 'mp4' : 'webm', used: p.input.basemap }
}

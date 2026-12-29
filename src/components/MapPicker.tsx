import L from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type React from 'react'
import { drawnDayRoute } from '../lib/dayRoute'
import { getTrackByDate } from '../lib/db'
import { reverseGeocode } from '../lib/geocode'
import { formatTime } from '../lib/ledger'
import type { GeoPoint } from '../lib/types'
import { Icon } from './Icon'
import { useBaseLayer } from './MapView'

interface Props {
  /** 打開時地圖的中心 */
  start: GeoPoint
  onCancel: () => void
  onConfirm: (p: GeoPoint) => void
  /** 這筆紀錄的日期與時間：地圖上畫出當天的軌跡，並標出那個時間人在哪裡（2026-12-29 使用者要求） */
  date?: string
  time?: number
}

/**
 * 在地圖上手動調整位置：大頭針固定在畫面中間，拖動地圖讓它對準，再按「確定」。
 */
export function MapPicker({ start, onCancel, onConfirm, date, time }: Props) {
  const elRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const [center, setCenter] = useState<GeoPoint>(start)
  const [dragging, setDragging] = useState(false)
  const [label, setLabel] = useState<string>('')

  useEffect(() => {
    const map = L.map(elRef.current!, { zoomControl: false, attributionControl: true })
    map.attributionControl.setPrefix(false)
    map.setView([start.lat, start.lng], 17)
    map.on('movestart', () => setDragging(true))
    map.on('moveend', () => {
      setDragging(false)
      const c = map.getCenter()
      setCenter({ lat: c.lat, lng: c.lng })
    })
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 當天的軌跡：路線（跟地圖頁一樣，貼齊道路只用存過的結果）＋定位點（點一下大頭針移過去）＋紀錄時間所在的位置
  useEffect(() => {
    if (!date) return
    let alive = true
    let layer: L.LayerGroup | null = null
    ;(async () => {
      const [track, drawn] = await Promise.all([getTrackByDate(date), drawnDayRoute(date, { offline: true }).catch(() => null)])
      const map = mapRef.current
      if (!alive || !map || !track.length) return
      const renderer = L.canvas({ padding: 0.5 })
      layer = L.layerGroup().addTo(map)
      const line = (drawn && drawn.length > 1 ? drawn : track).map((p) => L.latLng(p.lat, p.lng))
      if (line.length > 1) {
        L.polyline(line, { color: '#FFFFFF', weight: 8, opacity: 0.9, interactive: false, renderer }).addTo(layer)
        L.polyline(line, { color: '#8A5A3B', weight: 4, opacity: 0.85, interactive: false, renderer }).addTo(layer)
      }
      for (const p of track) {
        L.circleMarker([p.lat, p.lng], { radius: 4, color: '#FFFFFF', weight: 1.5, fillColor: '#2B6CB0', fillOpacity: 0.9, interactive: false, renderer }).addTo(layer)
        // 看不見的大圓，手指比較好點到
        L.circleMarker([p.lat, p.lng], { radius: 14, stroke: false, fillOpacity: 0, renderer })
          .on('click', () => map.panTo([p.lat, p.lng]))
          .addTo(layer)
      }
      // 紀錄的時間人在哪裡：最接近那個時間的定位點
      if (time != null) {
        let near = track[0]
        for (const p of track) if (Math.abs(p.time - time) < Math.abs(near.time - time)) near = p
        if (Math.abs(near.time - time) <= 2 * 3600_000) {
          L.circleMarker([near.lat, near.lng], { radius: 9, color: '#FFFFFF', weight: 3, fillColor: '#D9480F', fillOpacity: 1, interactive: false })
            .bindTooltip(`${formatTime(near.time)} 在這裡`, { permanent: true, direction: 'top', offset: [0, -10], className: 'picker-time-tip' })
            .addTo(layer)
          L.circleMarker([near.lat, near.lng], { radius: 18, stroke: false, fillOpacity: 0 })
            .on('click', () => map.panTo([near.lat, near.lng]))
            .addTo(layer)
        }
      }
    })()
    return () => {
      alive = false
      layer?.remove()
    }
  }, [date, time])

  // 底圖：一定要放在「建立地圖」之後，effect 依宣告順序執行，地圖建好了才加得上去
  const tileFilter = useBaseLayer(mapRef)

  // 停下來時查一下這裡的地址，讓使用者確認
  useEffect(() => {
    if (dragging) return
    let alive = true
    setLabel('')
    const t = setTimeout(() => {
      reverseGeocode(center).then((g) => alive && setLabel(g ? (g.address ?? g.name) : ''))
    }, 400)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [center, dragging])

  return createPortal(
    <div className="picker" role="dialog" aria-modal="true" aria-label="在地圖上調整位置">
      <div
        ref={elRef}
        className="map-fill map-tint"
        style={{ '--tile-filter': tileFilter } as React.CSSProperties}
        aria-label="拖動地圖讓大頭針對準位置"
      />
      <div className={`picker-pin${dragging ? ' lifted' : ''}`} aria-hidden="true">
        <svg width="44" height="58" viewBox="0 0 44 58">
          <path d="M22 56 C 18 46 2 34 2 21 A 20 20 0 1 1 42 21 C 42 34 26 46 22 56 Z" fill="#A0612B" stroke="#fff" strokeWidth="3" />
          <circle cx="22" cy="21" r="8" fill="#fff" />
        </svg>
        <span className="picker-shadow" />
      </div>
      <div className="picker-top">
        <button className="round-btn" aria-label="取消" onClick={onCancel}>
          <Icon name="close" size={20} />
        </button>
        <div className="picker-hint">{date ? '拖動地圖或點軌跡上的點來選位置' : '拖動地圖，讓大頭針對準位置'}</div>
      </div>
      <div className="picker-bottom">
        <div className="picker-label">
          <Icon name="pin" size={18} />
          <span>{dragging ? '移動中…' : label || '查詢地址中…'}</span>
        </div>
        <button className="btn-primary picker-ok" onClick={() => onConfirm(center)} disabled={dragging}>
          確定位置
        </button>
      </div>
    </div>,
    document.body,
  )
}

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import type { Stroke } from '../model/project'

const PENS = [
  { color: '#5A4A55', label: 'こげ茶' },
  { color: '#D97E92', label: 'ピンク' },
  { color: '#4E8F78', label: 'みどり' },
  { color: '#C98A1E', label: 'からし' },
]
const WIDTHS = [{ w: 2, label: '細' }, { w: 4, label: '中' }, { w: 8, label: '太' }]
const RATIO = 4 / 3 // メモ帳の横:縦

/** 手書きで構成図をメモする紙。線は作品ごとに保存される */
export default function SketchPad({ strokes, onChange }: { strokes: Stroke[]; onChange: (s: Stroke[]) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef<Stroke | null>(null)
  const [pen, setPen] = useState(PENS[0].color)
  const [custom, setCustom] = useState('#8FB3E0')
  const [width, setWidth] = useState(4)
  const [erase, setErase] = useState(false)
  const [redo, setRedo] = useState<Stroke[]>([])

  /** 線を全部描き直す（サイズが変わったときも同じ見た目になる） */
  const paint = (list: Stroke[]) => {
    const c = canvas.current
    if (!c) return
    const W = c.clientWidth, H = c.clientHeight, dpr = window.devicePixelRatio || 1
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    for (const s of list) {
      g.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over'
      g.strokeStyle = s.color
      g.lineWidth = s.width * (W / 800)
      g.lineCap = 'round'; g.lineJoin = 'round'
      g.beginPath()
      for (let k = 0; k < s.pts.length; k += 2) {
        const x = s.pts[k] * W, y = s.pts[k + 1] * H
        if (k === 0) g.moveTo(x, y); else g.lineTo(x, y)
      }
      if (s.pts.length === 2) g.lineTo(s.pts[0] * W + 0.1, s.pts[1] * H)
      g.stroke()
    }
    g.globalCompositeOperation = 'source-over'
  }

  useEffect(() => { paint(strokes) })
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ro = new ResizeObserver(() => paint(drawing.current ? [...strokes, drawing.current] : strokes))
    ro.observe(c)
    return () => ro.disconnect()
  })

  const point = (e: RPointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }
  const down = (e: RPointerEvent) => {
    if (e.button === 2) return
    canvas.current!.setPointerCapture(e.pointerId)
    drawing.current = { color: pen, width: erase ? width * 4 : width, erase, pts: point(e) }
    paint([...strokes, drawing.current])
  }
  const move = (e: RPointerEvent) => {
    if (!drawing.current) return
    drawing.current.pts.push(...point(e))
    paint([...strokes, drawing.current])
  }
  const up = () => {
    if (!drawing.current) return
    const s = drawing.current
    drawing.current = null
    s.pts = s.pts.map(v => Math.round(v * 10000) / 10000) // 保存を軽くする
    setRedo([])
    onChange([...strokes, s])
  }

  return (
    <div className="sketch">
      <div className="sketchTools" role="toolbar" aria-label="手書きの道具">
        <div className="toolGroup" role="group" aria-label="ペンの色">
          {PENS.map(p => (
            <button key={p.color} className="swatch" aria-label={p.label} aria-pressed={!erase && pen === p.color}
              style={{ background: p.color }} onClick={() => { setPen(p.color); setErase(false) }} />
          ))}
          {/* じぶんで選ぶ色。虹色の輪の中に、今選んでいる色が出る */}
          <label className={`swatch custom ${!erase && !PENS.some(p => p.color === pen) ? 'on' : ''}`} title="じぶんで色を選ぶ">
            <span className="customDot" style={{ background: custom }} />
            <input type="color" aria-label="じぶんで色を選ぶ" value={custom}
              onChange={e => { setCustom(e.target.value); setPen(e.target.value); setErase(false) }}
              onClick={() => { setPen(custom); setErase(false) }} />
          </label>
        </div>
        <div className="toolGroup" role="group" aria-label="線の太さ">
          {WIDTHS.map(x => (
            <button key={x.w} className="chip" aria-pressed={width === x.w} onClick={() => setWidth(x.w)}>{x.label}</button>
          ))}
        </div>
        <button className="chip" aria-pressed={erase} onClick={() => setErase(v => !v)}>消しゴム</button>
        <div className="toolGroup end">
          <button className="btn" disabled={!strokes.length} onClick={() => { setRedo(r => [...r, strokes[strokes.length - 1]]); onChange(strokes.slice(0, -1)) }}>元に戻す</button>
          <button className="btn" disabled={!redo.length} onClick={() => { onChange([...strokes, redo[redo.length - 1]]); setRedo(r => r.slice(0, -1)) }}>やり直す</button>
          <button className="btn ghost" disabled={!strokes.length} onClick={() => { setRedo([]); onChange([]) }}>全部消す</button>
        </div>
      </div>
      <canvas ref={canvas} className="sketchPaper" style={{ aspectRatio: String(RATIO), cursor: erase ? 'cell' : 'crosshair' }}
        aria-label="手書きメモ。指やペン、マウスで描けます"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <p className="sub small">完成形の形、段ごとの増やし方、色の切りかえなど、思いついたことを自由に描いておけます。この作品だけに保存されます。</p>
    </div>
  )
}

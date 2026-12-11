import type { ReactNode } from 'react'
import { leadChains } from '../model/stitch'
import { rowColor, type Project } from '../model/project'
import { StitchShape, symbolHeight } from './Symbols'
import { useSettings } from '../settings'

type Mode = 'knit' | 'edit' | 'view'

interface Props {
  project: Project
  mode: Mode
  sel?: number // 編集中の段
  pick?: number // 編集中の目
  onTap?: (r: number, i: number) => void
  /** 右クリックされた目（消すときなど） */
  onContext?: (r: number, i: number) => void
  label?: string
}

const ROW_GAP = 5
const CH_STEP = 10

export default function Chart({ project, mode, sel = -1, pick = -1, onTap, onContext, label = '編み図' }: Props) {
  const { leftHanded } = useSettings()
  const { cur } = project
  const before = (r: number, i: number) => r < cur.r || (r === cur.r && i < cur.i)

  const stitch = (r: number, i: number, s: string, x: number, y: number, rot: number) => {
    let cls = 'st'
    const color = rowColor(project, r)
    if (mode === 'knit') {
      if (r === cur.r && i === cur.i) cls += ' now'
      else if (before(r, i)) cls += color ? '' : ' done'
      else if (color) cls += ' pale' // 糸の色がある段は、これから編む目を薄く
    }
    else if (mode === 'edit') { if (r !== sel) cls += ' fade'; else if (i === pick) cls += ' now' }
    else if (!color && before(r, i)) cls += ' done'
    if (color && isLight(color)) cls += ' light'
    const h = s === 'chH' ? 6 : symbolHeight(s)
    return (
      <g key={`${r}-${i}`} className={cls} style={color && !cls.includes('now') ? { color } : undefined} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)})`}
        onClick={onTap ? () => onTap(r, i) : undefined}
        onContextMenu={onContext ? e => { e.preventDefault(); onContext(r, i) } : undefined}>
        {cls.includes('now') && <circle className="halo" cy={-Math.max(h, 8) / 2} r={Math.max(h, 10) / 2 + 5} />}
        <StitchShape s={s} />
      </g>
    )
  }

  const { nodes, vb } = project.shape === 'flat' ? flat(project, stitch) : project.shape === 'oval' ? oval(project, stitch) : round(project, stitch)
  const ratio = Math.min(1.7, Math.max(0.75, vb[2] / vb[3]))

  // 左利きモード：全体を左右反転する（段の数字は Label の中で読める向きに戻す）
  const box = leftHanded ? [-(vb[0] + vb[2]), vb[1], vb[2], vb[3]] : vb
  return (
    <svg className={`chart ${onTap ? 'tappable' : ''}`} viewBox={box.map(v => v.toFixed(1)).join(' ')}
      style={{ aspectRatio: ratio.toFixed(3) }} role="img" aria-label={leftHanded ? `${label}（左利き用に反転）` : label}>
      {leftHanded ? <g transform="scale(-1 1)">{nodes}</g> : nodes}
    </svg>
  )
}

type StitchFn = (r: number, i: number, s: string, x: number, y: number, rot: number) => ReactNode

/** 円編み：中心から外へ。立ち上がりの鎖は真上に積む */
function round(p: Project, stitch: StitchFn) {
  const nodes: ReactNode[] = []
  let R = p.ring ? 14 : 8
  if (p.ring) nodes.push(<circle key="ring" className="ring" r={7} />)
  p.rows.forEach((row, r) => {
    const L = leadChains(row), m = row.length - L
    let band = L * CH_STEP
    for (let i = L; i < row.length; i++) band = Math.max(band, symbolHeight(row[i]))
    const base = R + 2
    row.forEach((s, i) => {
      const a = i < L ? -90 : -90 + (360 * (i - L + 1)) / (m + 1)
      const rad = i < L ? base + i * CH_STEP : base
      const t = (a * Math.PI) / 180
      nodes.push(stitch(r, i, s, rad * Math.cos(t), rad * Math.sin(t), a + 90))
    })
    const t = ((-90 - 180 / (m + 1)) * Math.PI) / 180, lr = base + band / 2
    nodes.push(<Label key={`l${r}`} x={lr * Math.cos(t) - 14} y={lr * Math.sin(t) + 3}>{String(r + 1)}</Label>)
    R = base + band + ROW_GAP
  })
  // 目が少ないうちに記号が巨大にならないよう、最低限の広さをとる
  const E = Math.max(R + 6, 90)
  return { nodes, vb: [-E, -E, E * 2, E * 2] }
}

/** 往復編み：下から上へ。奇数段は右→左、偶数段は左→右 */
function flat(p: Project, stitch: StitchFn) {
  const W = 16
  const nodes: ReactNode[] = []
  // 各目に列番号をふる。立ち上がりの鎖が2目以上なら0列目、1目なら端の外側（-1）
  const cols = p.rows.map((row, r) => {
    if (r === 0) return row.map((_, i) => i)
    const L = leadChains(row)
    let c = L >= 2 ? 1 : 0
    return row.map((_, i) => (i < L ? (L >= 2 ? 0 : -1) : c++))
  })
  const width = Math.max(1, ...cols.map(a => Math.max(0, ...a) + 1))
  let y = 0, top = 0
  p.rows.forEach((row, r) => {
    const dir = r % 2 === 0 ? 1 : -1
    const L = r === 0 ? 0 : leadChains(row)
    const X = (c: number) => (dir > 0 ? c * W + W / 2 : (width - 1 - c) * W + W / 2)
    let band = r === 0 ? 8 : L * CH_STEP
    if (r > 0) for (let i = L; i < row.length; i++) band = Math.max(band, symbolHeight(row[i]))
    row.forEach((s, i) => {
      nodes.push(r === 0 ? stitch(r, i, 'chH', X(cols[r][i]), y, 0) : stitch(r, i, s, X(cols[r][i]), i < L ? y - i * CH_STEP : y, 0))
    })
    if (r > 0) {
      const lx = dir < 0 ? width * W + W + 6 : -W - 6
      nodes.push(<Label key={`l${r}`} anchor={dir < 0 ? 'start' : 'end'} x={lx} y={y - band / 2 + 3}>
        {dir < 0 ? `←${r}` : `${r}→`}</Label>)
    }
    top = y - band
    y = top - ROW_GAP
  })
  let x0 = -W - 30, x1 = width * W + W + 30
  const minW = 260
  if (x1 - x0 < minW) { const pad = (minW - (x1 - x0)) / 2; x0 -= pad; x1 += pad }
  const h = Math.max(-top + 22, 120)
  return { nodes, vb: [x0, 12 - h, x1 - x0, h] }
}

/**
 * 楕円編み：作り目の鎖を横に置き、そのまわりを競技場の形（直線＋半円）にぐるっと回る。
 * 右端の上から始めて、上側を左へ → 左端をまわって → 下側を右へ → 右端をまわって戻る。
 */
function oval(p: Project, stitch: StitchFn) {
  const W = 16
  const nodes: ReactNode[] = []
  const N = p.rows[0].length
  const S = Math.max(0, (N - 1) * W) // 直線部分の長さ
  const half = S / 2
  p.rows[0].forEach((_, i) => nodes.push(stitch(0, i, 'chH', -half + i * W, 3, 0)))

  /** 周の長さ d の位置と、外向きの角度（rot） */
  const at = (R: number, d: number): [number, number, number] => {
    const arc = Math.PI * R
    if (d < S) return [half - d, -R, 0]
    d -= S
    if (d < arc) { const t = -Math.PI / 2 - d / R; return [-half + R * Math.cos(t), R * Math.sin(t), (t * 180) / Math.PI + 90] }
    d -= arc
    if (d < S) return [-half + d, R, 180]
    d -= S
    const t = Math.PI / 2 - d / R
    return [half + R * Math.cos(t), R * Math.sin(t), (t * 180) / Math.PI + 90]
  }

  let R = 12, outer = 12
  p.rows.forEach((row, r) => {
    if (r === 0) return
    const L = leadChains(row), m = row.length - L
    let band = L * CH_STEP
    for (let i = L; i < row.length; i++) band = Math.max(band, symbolHeight(row[i]))
    const P = 2 * S + 2 * Math.PI * R
    row.forEach((s, i) => {
      if (i < L) { nodes.push(stitch(r, i, s, half, -R - i * CH_STEP, 0)); return }
      const [x, y, rot] = at(R, (P * (i - L + 1)) / (m + 1))
      nodes.push(stitch(r, i, s, x, y, rot))
    })
    nodes.push(<Label key={`l${r}`} x={half + 8} y={-R - band / 2 + 3}>{String(r)}</Label>)
    outer = R + band
    R = outer + ROW_GAP
  })
  const ex = Math.max(half + outer + 10, 90), ey = Math.max(outer + 10, 60)
  return { nodes, vb: [-ex, -ey, ex * 2, ey * 2] }
}

/** 白っぽい糸の色（そのままだと背景に溶けるので、ふちを付ける） */
export function isLight(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return false
  const n = parseInt(m[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.78
}

/** 段の数字。左利きモードで反転しても、文字は読める向きのまま（矢印は向きを入れかえる） */
function Label({ x, y, anchor = 'start', children }: { x: number; y: number; anchor?: 'start' | 'end'; children: string }) {
  const { leftHanded } = useSettings()
  if (!leftHanded) return <text className="rlab" x={x} y={y} textAnchor={anchor}>{children}</text>
  const flipped = children.replace(/[←→]/g, c => (c === '←' ? '→' : '←'))
  return (
    <text className="rlab" transform="scale(-1 1)" x={-x} y={y} textAnchor={anchor === 'start' ? 'end' : 'start'}>
      {/* 「←3」は反転すると「3→」の位置に来るので、数字と矢印の並びも入れかえる */}
      {/^[←→]/.test(flipped) ? flipped.slice(1) + flipped[0] : /[←→]$/.test(flipped) ? flipped.slice(-1) + flipped.slice(0, -1) : flipped}
    </text>
  )
}

import { leadChains, stitchCount } from './stitch'

export type Shape = 'round' | 'flat' | 'oval'

/**
 * 1つの作品。
 * round: rows[0] が1段目（わの作り目から）
 * flat : rows[0] が作り目の鎖、rows[1] から往復に編む
 * oval : rows[0] が作り目の鎖、rows[1] から作り目のまわりをぐるっと編む（楕円編み）
 */
export interface Project {
  id: string
  name: string
  shape: Shape
  ring: boolean
  rows: string[][]
  cur: { r: number; i: number }
  updatedAt: number
  /** 手書きメモ（線の集まり） */
  sketch?: Stroke[]
  /** draft = 下書き（描くだけに出る） / ready = 完成（編むにも出る）。古いデータは完成扱い */
  status?: 'draft' | 'ready'
  /** 完成写真をのせた時刻（写真そのものは photos.ts の IndexedDB に入れる） */
  photoAt?: number
  /** 段ごとの糸の色（rows と同じ並び。null は色なし） */
  rowColors?: (string | null)[]
  /** かぎ針の号数（HOOKS の値） */
  hook?: string
  /** 糸のメモ（名前・色・何玉など） */
  yarn?: string
  /** アプリに最初から入っている見本（自分の作品の数には入れない） */
  sample?: boolean
}

/** 日本のかぎ針の号数と太さ */
export const HOOKS = [
  { v: '2/0', mm: 2.0 }, { v: '3/0', mm: 2.3 }, { v: '4/0', mm: 2.5 }, { v: '5/0', mm: 3.0 },
  { v: '6/0', mm: 3.5 }, { v: '7/0', mm: 4.0 }, { v: '7.5/0', mm: 4.5 }, { v: '8/0', mm: 5.0 },
  { v: '9/0', mm: 5.5 }, { v: '10/0', mm: 6.0 }, { v: '7mm', mm: 7 }, { v: '8mm', mm: 8 }, { v: '10mm', mm: 10 },
]
export const hookLabel = (v?: string) => {
  const h = HOOKS.find(x => x.v === v)
  if (!h) return ''
  return h.v.endsWith('mm') ? `ジャンボ ${h.v}` : `${h.v}号（${h.mm.toFixed(1)}mm）`
}

/** 段の糸の色（なければ null） */
export const rowColor = (p: Project, r: number) => p.rowColors?.[r] ?? null
export const shapeLabel = (p: Project) => (p.shape === 'round' ? '円編み' : p.shape === 'oval' ? '楕円編み' : '往復編み')

export const isReady = (p: Project) => (p.status ?? 'ready') === 'ready'

/** 手書きの1本の線。座標はメモ帳の幅・高さを1とした割合 */
export interface Stroke {
  color: string
  width: number
  erase?: boolean
  pts: number[] // x0, y0, x1, y1, ...
}

const rep = <T,>(a: T[], n: number): T[] => Array.from({ length: n }, () => a).flat()

export const newId = () => Math.random().toString(36).slice(2, 10)

export function sampleRound(): Project {
  return {
    id: newId(), name: 'はじめてのコースター', shape: 'round', ring: true, status: 'ready', sample: true, updatedAt: Date.now(),
    cur: { r: 0, i: 0 },
    rows: [
      ['ch', ...rep(['sc'], 6), 'sl'],
      ['ch', ...rep(['sc*2'], 6), 'sl'],
      ['ch', ...rep(['sc', 'sc*2'], 6), 'sl'],
      ['ch', 'ch', 'ch', 'dc', 'dc*2', ...rep(['dc', 'dc', 'dc*2'], 5), 'sl'],
      ['ch', ...rep(['sc', 'sc', 'sc', 'sc*2'], 6), 'sl'],
    ],
  }
}

export function sampleFlat(): Project {
  return {
    id: newId(), name: 'しましまの四角コースター', shape: 'flat', ring: false, status: 'ready', sample: true, updatedAt: Date.now() - 1000,
    cur: { r: 0, i: 0 },
    rows: [
      rep(['ch'], 10),
      ['ch', ...rep(['sc'], 10)],
      ['ch', 'ch', 'ch', ...rep(['dc'], 9)],
      ['ch', ...rep(['sc'], 10)],
      ['ch', 'ch', 'ch', ...rep(['dc'], 9)],
      ['ch', ...rep(['sc'], 10)],
    ],
  }
}

export function blankProject(shape: Shape, foundation = 10): Project {
  return {
    id: newId(), shape, ring: shape === 'round', status: 'draft', updatedAt: Date.now(), cur: { r: 0, i: 0 },
    name: shape === 'round' ? '新しい丸の編み図' : shape === 'oval' ? '新しい楕円の編み図' : '新しい四角の編み図',
    rows: shape === 'round' ? [['ch']] : [rep(['ch'], foundation), ['ch']],
  }
}

/** 鎖の作り目から始める形（往復・楕円）は rows[0] が作り目 */
export const fromChain = (p: Project) => p.shape === 'flat' || p.shape === 'oval'
export const isFoundation = (p: Project, r: number) => fromChain(p) && r === 0
export const rowLabel = (p: Project, r: number) =>
  fromChain(p) ? (r === 0 ? '作り目' : `${r}段目`) : `${r + 1}段目`
export const rowCount = (p: Project, r: number) =>
  isFoundation(p, r) ? p.rows[r].length : stitchCount(p.rows[r])

export function progress(p: Project) {
  const total = p.rows.reduce((a, b) => a + b.length, 0)
  const done = p.rows.slice(0, p.cur.r).reduce((a, b) => a + b.length, 0) + p.cur.i
  return { total, done, ratio: total ? Math.min(1, done / total) : 0, finished: total > 0 && done >= total }
}

/** 編む位置を1目すすめる／もどす */
export function step(p: Project, d: 1 | -1): Project['cur'] {
  const R = p.rows, last = R.length - 1
  let { r, i } = p.cur
  if (d > 0) {
    if (r >= last && i >= R[last].length) return { r: 0, i: 0 }
    i++
    if (i >= R[r].length && r < last) { r++; i = 0 }
  } else {
    if (i > 0) i--
    else if (r > 0) { r--; i = R[r].length - 1 }
  }
  return { r, i }
}

/** 今の目についての補足（立ち上がり・作り目・裏返し） */
export function stepNote(p: Project) {
  const { r, i } = p.cur
  const row = p.rows[r] ?? []
  if (isFoundation(p, r)) return `作り目です。全部で${row.length}目編みます。`
  const L = leadChains(row)
  const turn = p.shape === 'flat' && i === 0 ? '編み地を裏返してから始めます。' : ''
  const around = p.shape === 'oval' && r === 1 && i === L
    ? '作り目の鎖の片側に編んでいき、端まで来たら向きを変えて、反対側にも編みます。' : ''
  if (i < L) return turn + `立ち上がりの鎖${L}目${L >= 2 ? 'は1目と数えます。' : 'は目数に数えません。'}`
  return turn + around
}

// ---- 保存（このブラウザの中だけ） ----
const KEY = 'hitome.projects.v1'

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const list = JSON.parse(raw) as Project[]
      if (Array.isArray(list)) return list.map(markOldSample)
    }
  } catch { /* 読めないときは見本から */ }
  return [sampleRound(), sampleFlat()]
}

/** この端末に保存されている自分の作品（見本は入れない）。一度も保存していなければ空 */
export function loadLocalSaved(): Project[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Project[]
    return Array.isArray(list) ? list.map(markOldSample).filter(p => !p.sample) : []
  } catch { return [] }
}

/** 見本の印がなかったころに保存された見本を見つける */
function markOldSample(p: Project): Project {
  if (p.sample !== undefined) return p
  const s = p.name === 'はじめてのコースター' ? sampleRound() : p.name === 'しましまの四角コースター' ? sampleFlat() : null
  return s && JSON.stringify(s.rows) === JSON.stringify(p.rows) ? { ...p, sample: true } : p
}

export function saveProjects(list: Project[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* 容量オーバーなどは無視 */ }
}

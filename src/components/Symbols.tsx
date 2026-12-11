import { describe, parse, type BaseId } from '../model/stitch'

// JIS の編み目記号を参考にした形。
// 原点が記号の根元、上（-y）が編み進む方向。
const X = 'M-5 -2L5 -12M5 -2L-5 -12'
const T = (h: number, slashes: number) =>
  `M0 0V${-h}M-6 ${-h}H6` + Array.from({ length: slashes }, (_, k) => `M-4 ${-9 - k * 6}L4 ${-14 - k * 6}`).join('')

const P = ({ d }: { d: string }) => (
  <path d={d} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
)

function One({ t }: { t: BaseId }) {
  switch (t) {
    case 'ch': return <ellipse cx={0} cy={-5} rx={3.2} ry={5} fill="none" stroke="currentColor" strokeWidth={1.8} />
    case 'sl': return <ellipse cx={0} cy={-3} rx={2.6} ry={3} fill="currentColor" />
    case 'sc': return <P d={X} />
    case 'hdc': return <P d={T(18, 0)} />
    case 'dc': return <P d={T(24, 1)} />
    case 'tr': return <P d={T(30, 2)} />
  }
}

/** 編み入れ・一度の記号を扇形に開く角度 */
const fan = (k: number, two = 24, spread = 80) => {
  const step = Math.min(k === 2 ? two : two - 2, spread / (k - 1))
  return Array.from({ length: k }, (_, j) => (j - (k - 1) / 2) * step)
}

/** 1つの目の記号。'ring' はわの作り目、'chH' は作り目の横向きの鎖 */
export function StitchShape({ s }: { s: string }) {
  if (s === 'ring') return (
    <g fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx={0} cy={-12} r={9} /><circle cx={0} cy={-12} r={6} />
    </g>
  )
  if (s === 'chH') return <g transform="translate(0 -3) rotate(90) translate(0 5)"><One t="ch" /></g>
  const o = parse(s)
  if (o.n > 1) {
    // 細編みの編み入れは、根元から短い線を出して先に×を置く（JIS のV字の形）
    const stem = o.t === 'sc'
    return <>{fan(o.n, stem ? 64 : 24, stem ? 120 : 80).map((a, k) => (
      <g key={k} transform={`rotate(${a.toFixed(1)})`}>
        {stem ? <>
          <P d="M0 0V-7.5" />
          {/* ×は傾けずにまっすぐ置く */}
          <g transform={`translate(0 -11) rotate(${(-a).toFixed(1)})`}><P d="M-3.2 3.2L3.2 -3.2M3.2 3.2L-3.2 -3.2" /></g>
        </> : <One t={o.t} />}
      </g>
    ))}</>
  }
  if (o.tog > 1) {
    const top = o.t === 'sc' ? 12 : o.t === 'hdc' ? 18 : o.t === 'dc' ? 24 : 30
    return <>{fan(o.tog).map((a, k) => <g key={k} transform={`rotate(${a.toFixed(1)} 0 ${-top})`}><One t={o.t} /></g>)}</>
  }
  return <One t={o.t} />
}

/** ボタンやリストに置く小さな記号 */
export function StitchIcon({ s, size = 40 }: { s: string; size?: number }) {
  // 記号の高さの真ん中が、アイコンの真ん中にくるようにする
  const h = s === 'ring' ? 21 : s === 'chH' ? 6 : symbolHeight(s)
  return (
    <svg width={size} height={size} viewBox={`-17 ${(-h / 2 - 17).toFixed(1)} 34 34`} aria-hidden="true">
      <StitchShape s={s} />
    </svg>
  )
}

/** 記号の高さ（細編みの編み入れは根元の線の分だけ高い） */
export function symbolHeight(s: string) {
  const o = parse(s)
  return describe(s).height + (o.t === 'sc' && o.n > 1 ? 3 : 0)
}

import { useState } from 'react'
import type { Store } from '../App'
import { blankProject } from '../model/project'

function RoundPic() {
  const pts = (n: number, r: number, off: number) =>
    Array.from({ length: n }, (_, k) => { const a = ((off + (360 / n) * k) * Math.PI) / 180; return [32 + r * Math.cos(a), 32 + r * Math.sin(a)] })
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="32" cy="32" r="5" />
      {[...pts(6, 14, -90), ...pts(12, 26, -75)].map(([x, y], k) => <path key={k} d={`M${x - 3.5} ${y + 3.5}L${x + 3.5} ${y - 3.5}M${x + 3.5} ${y + 3.5}L${x - 3.5} ${y - 3.5}`} />)}
    </svg>
  )
}

function FlatPic() {
  return (
    <svg width="76" height="56" viewBox="0 0 76 56" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      {Array.from({ length: 5 }, (_, k) => <ellipse key={`c${k}`} cx={10 + k * 14} cy={48} rx={5} ry={3} />)}
      {[0, 1].flatMap(r => Array.from({ length: 5 }, (_, k) => {
        const x = 10 + k * 14, y = 32 - r * 16
        return <path key={`${r}-${k}`} d={`M${x - 3.5} ${y + 3.5}L${x + 3.5} ${y - 3.5}M${x + 3.5} ${y + 3.5}L${x - 3.5} ${y - 3.5}`} />
      }))}
    </svg>
  )
}

/** 新しく作る：わの作り目／鎖の作り目 */
export default function NewProject({ store, layout = 'column' }: { store: Store; layout?: 'column' | 'row' }) {
  const [chains, setChains] = useState(10)
  return (
    <div className={`newGrid ${layout}`}>
      <button className="newCard" onClick={() => store.add(blankProject('round'), 'draw')}>
        <span className="newPic pink"><RoundPic /></span>
        <span className="newText"><b>わの作り目から</b><span>丸いもの。コースターやお花に</span></span>
      </button>
      <div className="newCard asGroup">
        <div className="newMain">
          <span className="newPic mint"><FlatPic /></span>
          <span className="newText"><b>鎖の作り目から</b><span>作り目の数を決めて、編み方を選びます</span></span>
        </div>
        <div className="stepper small" role="group" aria-label="作り目の鎖の数">
          <span>作り目の鎖</span>
          <button onClick={() => setChains(c => Math.max(1, c - 1))} aria-label="作り目を減らす" disabled={chains <= 1}>−</button>
          <output>{chains}</output>
          <button onClick={() => setChains(c => Math.min(200, c + 1))} aria-label="作り目を増やす">＋</button>
          <span>目</span>
        </div>
        <div className="chainWays">
          <button className="wayBtn" onClick={() => store.add(blankProject('flat', chains), 'draw')}>
            <b>往復に編む</b><span>四角。マフラーなど</span>
          </button>
          <button className="wayBtn" onClick={() => store.add(blankProject('oval', chains), 'draw')}>
            <b>ぐるっと編む</b><span>楕円。バッグの底など</span>
          </button>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import type { Store } from '../App'
import Icon from '../components/Icons'

/** 編み図なしで、段と目を数えるだけのカウンター */
interface CounterState {
  row: number // 今の段（1から）
  stitches: number // 今の段で編んだ目
  target: number | null // この段で何目編むか（なくてもいい）
  history: { row: number; count: number }[] // 編み終わった段
}

const KEY = 'hitome.counter.v1'
const EMPTY: CounterState = { row: 1, stitches: 0, target: null, history: [] }

function load(): CounterState {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...EMPTY, ...JSON.parse(raw) } } catch { /* noop */ }
  return EMPTY
}

export default function Counter({ store }: { store: Store }) {
  const [c, setC] = useState<CounterState>(load)
  const [confirmReset, setConfirmReset] = useState(false)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(c)) } catch { /* noop */ } }, [c])

  const plus = (d: number) => setC(s => ({ ...s, stitches: Math.max(0, s.stitches + d) }))
  const nextRow = () => setC(s => ({ ...s, row: s.row + 1, stitches: 0, history: [...s.history, { row: s.row, count: s.stitches }] }))
  const backRow = () => setC(s => {
    const last = s.history[s.history.length - 1]
    return last ? { ...s, row: last.row, stitches: last.count, history: s.history.slice(0, -1) } : s
  })

  // キーボード：スペース／→ で＋1、← で−1、Enter で次の段
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, button')) return
      if (e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); plus(1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); plus(-1) }
      if (e.key === 'Enter') { e.preventDefault(); nextRow() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const reached = c.target != null && c.stitches >= c.target
  const lastCount = c.history[c.history.length - 1]?.count

  return (
    <div className="page">
      <div className="topBar">
        <button className="backBtn" onClick={() => store.go('knit')}><Icon name="back" size={20} /><span>作品をえらぶ</span></button>
      </div>
      <header className="pageHead">
        <h1>段数カウンター</h1>
        <p className="sub">編み図なしで、段と目を数えます。本や動画を見ながら編むときに。</p>
      </header>

      <div className="split counter">
        <section className="card counterMain" aria-live="polite">
          <div className="counterRow"><b>{c.row}</b>段目</div>
          <div className={`counterNum ${reached ? 'reached' : ''}`}>
            <b>{c.stitches}</b><span>目{c.target != null ? ` ／ ${c.target}目` : ''}</span>
          </div>
          {reached && <p className="okBox">この段の目数になりました。「次の段へ」を押しましょう。</p>}
          <button className="btn primary huge" onClick={() => plus(1)}>＋1目</button>
          <div className="counterBtns">
            <button className="btn big" onClick={() => plus(-1)} disabled={c.stitches === 0}>−1目</button>
            <button className="btn big" onClick={nextRow}>次の段へ</button>
          </div>
          <p className="sub small center">キーボードなら スペースで＋1目、Enter で次の段へ。</p>
        </section>

        <div className="panel">
          <section className="card stack">
            <div className="stepper" role="group" aria-label="この段の目数（目標）">
              <span>この段の目数</span>
              <button aria-label="減らす" disabled={!c.target} onClick={() => setC(s => ({ ...s, target: s.target && s.target > 1 ? s.target - 1 : null }))}>−</button>
              <output>{c.target ?? '—'}</output>
              <button aria-label="増やす" onClick={() => setC(s => ({ ...s, target: (s.target ?? Math.max(lastCount ?? 0, 5)) + (s.target ? 1 : 0) }))}>＋</button>
              <span>目</span>
            </div>
            <p className="sub small">決めておくと、その目数になったときにお知らせします。なくても使えます。</p>
          </section>

          <section className="card">
            <div className="secRow">
              <h2 className="secTitle">編んだ段</h2>
              <button className="btn ghost" disabled={!c.history.length} onClick={backRow}>1段もどす</button>
            </div>
            {c.history.length === 0 ? <p className="sub small">「次の段へ」を押すと、ここに記録されます。</p> : (
              <ul className="rowList">
                {[...c.history].reverse().map(h => (
                  <li key={h.row}><span>{h.row}段目</span><span className="num">{h.count}目</span></li>
                ))}
              </ul>
            )}
          </section>

          <div className="acts">
            {confirmReset ? (
              <>
                <span className="warnText">最初からにしますか？記録も消えます。</span>
                <button className="btn" onClick={() => setConfirmReset(false)}>やめる</button>
                <button className="btn danger" onClick={() => { setC(EMPTY); setConfirmReset(false) }}>最初からにする</button>
              </>
            ) : <button className="btn ghost" onClick={() => setConfirmReset(true)}>最初からにする</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

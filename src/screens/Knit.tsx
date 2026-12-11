import { useEffect } from 'react'
import type { Store } from '../App'
import Chart from '../components/Chart'
import Icon from '../components/Icons'
import { StitchIcon } from '../components/Symbols'
import { describe } from '../model/stitch'
import { hookLabel, isReady, progress, rowCount, rowLabel, shapeLabel, step, stepNote, type Project } from '../model/project'
import ProjectPicker, { BackButton } from '../components/ProjectPicker'
import ChooseProject from './ChooseProject'
import { PhotoButton, usePhoto } from '../components/Photo'
import { useConfirmDelete } from '../components/ConfirmDelete'

export default function Knit({ store }: { store: Store }) {
  const p = store.active
  // 下書きの作品は「編む」では開かない
  if (!p || !isReady(p)) return <ChooseProject store={store} screen="knit" />
  return <KnitView p={p} store={store} />
}

function KnitView({ p, store }: { p: Project; store: Store }) {
  const pr = progress(p)
  const row = p.rows[p.cur.r] ?? []
  const s = row[p.cur.i] ?? 'ch'
  const info = describe(s)
  const move = (d: 1 | -1) => store.update({ ...p, cur: step(p, d) })
  const photo = usePhoto(p)
  const del = useConfirmDelete(store)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, button')) return
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); move(1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="page">
      <div className="topBar">
        <div className="acts">
          <BackButton store={store} label="作品をえらぶ" />
          <ProjectPicker store={store} current={p} screen="knit" />
        </div>
        <div className="acts">
          <button className="btn" onClick={() => store.go('draw')}>編み図を直す</button>
          <button className="iconBtn ghostIcon" aria-label="この作品を削除" title="この作品を削除" onClick={del.ask(p)}>
            <Icon name="trash" size={22} />
          </button>
        </div>
      </div>
      {del.dialog}
      <header className="pageHead">
        <h1>{p.name}</h1>
        <p className="sub">{shapeLabel(p)}・全{p.rows.length}段</p>
        {(p.hook || p.yarn) && (
          <p className="matLine">
            {p.hook && <span>かぎ針 <b>{hookLabel(p.hook)}</b></span>}
            {p.yarn && <span>糸 <b>{p.yarn}</b></span>}
          </p>
        )}
      </header>

      <div className="split">
        <section className="chartBox knitChart">
          <Chart project={p} mode="knit" onTap={(r, i) => store.update({ ...p, cur: { r, i } })} />
          <div className="legend">
            <span><i className="dot done" />編んだ目</span><span><i className="dot now" />いまの目</span><span><i className="dot todo" />これから</span>
          </div>
        </section>

        <div className="panel">
          <section className="card nowCard" aria-live="polite">
            <div className="nowHead">
              <span className="nowSym">{pr.finished ? <Icon name="yarn" size={56} /> : <StitchIcon s={s} size={72} />}</span>
              <div>
                <div className="where small">{pr.finished ? 'できあがり' : `${rowLabel(p, p.cur.r)}・${p.cur.i + 1}／${row.length}手順`}</div>
                <h2 className="nowName">{pr.finished ? 'おつかれさま！' : info.name}</h2>
              </div>
            </div>
            <p className="how">{pr.finished ? '全部の段を編み終えました。糸端を始末して完成です。' : stepNote(p) + info.how}</p>
            <div className="bar" role="progressbar" aria-label="全体の進み具合" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pr.ratio * 100)}>
              <b style={{ width: `${pr.ratio * 100}%` }} />
            </div>
            {pr.finished && (
              <div className="donePhoto">
                {photo
                  ? <img src={photo} alt={`${p.name}の写真`} />
                  : <p className="sub small">できあがった作品を写真に残しておきましょう。作品一覧にも写真が出ます。</p>}
                <PhotoButton p={p} store={store} className="btn primary">{photo ? '写真を変える' : 'できあがりの写真を撮る'}</PhotoButton>
              </div>
            )}
          </section>

          <div className="stepBtns">
            <button className="btn big" onClick={() => move(-1)}>もどる</button>
            <button className="btn primary big" onClick={() => move(1)}>{pr.finished ? '最初から' : '1目すすむ'}</button>
          </div>
          <p className="sub small">編み図の記号をタップすると、その目に移動できます。キーボードの ← → でも操作できます。</p>

          <section className="card">
            <h2 className="secTitle">段ごとの目数</h2>
            <ul className="rowList">
              {p.rows.map((_, r) => (
                <li key={r} className={r === p.cur.r ? 'cur' : ''}>
                  <span>{rowLabel(p, r)}{r < p.cur.r ? ' ✓' : ''}</span>
                  <span className="num">{rowCount(p, r)}目</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { Store } from '../App'
import Chart, { isLight } from '../components/Chart'
import Icon from '../components/Icons'
import ProjectPicker, { BackButton } from '../components/ProjectPicker'
import SketchPad from '../components/SketchPad'
import { useConfirmDelete } from '../components/ConfirmDelete'
import { StitchIcon } from '../components/Symbols'
import { BASE, MAX_N, MULTI, PALETTE, describe, encode, parse, usedCount } from '../model/stitch'
import { HOOKS, hookLabel, isFoundation, isReady, rowColor, rowCount, rowLabel, type Project } from '../model/project'
import ChooseProject, { NewProjectDialog } from './ChooseProject'

export default function Draw({ store }: { store: Store }) {
  const p = store.active
  if (!p) return <ChooseProject store={store} screen="draw" />
  // 作品が変わったら、編集中のコピーを作り直す
  return <DrawView key={p.id} saved={p} store={store} />
}

/**
 * 「描く」は保存するまで本体を書きかえない。
 * work = 編集中のコピー、saved = 保存されている作品
 */
function DrawView({ saved, store }: { saved: Project; store: Store }) {
  const [work, setWork] = useState<Project>(saved)
  const [dirty, setDirty] = useState(false)
  const [sel, setSel] = useState(Math.max(0, saved.rows.length - 1))
  const [pick, setPick] = useState(-1)
  const [undo, setUndo] = useState<Pick<Project, 'rows' | 'rowColors'>[]>([])
  const [tab, setTab] = useState<'chart' | 'memo'>('chart')
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState<'saved' | 'ready' | null>(null)
  const del = useConfirmDelete(store)

  const p = work
  const row = p.rows[sel] ?? []
  const F = isFoundation(p, sel)

  /** 保存（status を指定すると、下書き／完成も切りかえる） */
  const commit = (status: 'draft' | 'ready') => {
    store.update({ ...work, status })
    setWork(w => ({ ...w, status }))
    setDirty(false)
    setNotice(status === 'ready' ? 'ready' : 'saved')
  }

  // 保存していない変更があるあいだは、画面を離れる前に確認を出してもらう
  const latest = useRef(work)
  latest.current = work
  useEffect(() => {
    // 移動前の保存は、下書き／完成の状態をそのまま保つ
    store.setGuard(dirty ? { save: () => store.update({ ...latest.current, status: saved.status ?? 'ready' }) } : null)
  }, [dirty, store, saved.status])
  useEffect(() => () => store.setGuard(null), [store])

  /** 名前や、わの作り目などを変える */
  const change = (patch: Partial<Project>) => { setWork(w => ({ ...w, ...patch })); setDirty(true); setNotice(null) }

  /** 段のデータを変えるときは必ずここを通す（元に戻すため） */
  const edit = (fn: (rows: string[][], colors: (string | null)[]) => void, nextPick = pick, rowIndex = sel) => {
    const rows = p.rows.map(r => [...r])
    // 段の色は rows と同じ並びで持つ（段を足す・消すときも一緒に動かす）
    const colors = p.rows.map((_, r) => rowColor(p, r))
    setUndo(u => [...u.slice(-49), { rows: p.rows, rowColors: p.rowColors }])
    fn(rows, colors)
    change({ rows, rowColors: colors, cur: clampCur(rows, p.cur) })
    setPick(Math.min(nextPick, (rows[rowIndex]?.length ?? 0) - 1))
  }

  /** 右クリックした目を消す（作り目は最低1目残す） */
  const removeAt = (r: number, i: number) => {
    if (isFoundation(p, r) && p.rows[0].length <= 1) return
    setSel(r)
    edit(rows => { rows[r].splice(i, 1) }, -1, r)
  }

  const count = rowCount(p, sel)
  const prev = sel > 0 ? rowCount(p, sel - 1) : null
  const used = usedCount(row)

  return (
    <div className="page">
      <div className="topBar">
        <div className="acts">
          <BackButton store={store} label="作品をえらぶ" />
          <ProjectPicker store={store} current={saved} screen="draw" />
        </div>
        <div className="acts">
          <span className={`saveState ${dirty ? 'dirty' : ''}`} aria-live="polite">
            {dirty ? '保存していない変更があります' : isReady(saved) ? '完成した編み図' : '下書き'}
          </span>
          <button className="btn" onClick={() => commit('draft')} disabled={!dirty && !isReady(saved)}
            title="下書きとして保存します。「描く」だけに表示されます">保存</button>
          <button className="btn primary" onClick={() => commit('ready')} disabled={!dirty && isReady(saved)}
            title="完成として保存します。「編む」にも表示されます">完成</button>
          <button className="iconBtn ghostIcon" aria-label="この作品を削除" title="この作品を削除" onClick={del.ask(saved)}>
            <Icon name="trash" size={22} />
          </button>
          <button className="iconBtn" aria-label="新しい編み図を描く" title="新しい編み図を描く" onClick={() => setAdding(true)}>
            <Icon name="plus" size={24} />
          </button>
        </div>
      </div>
      {adding && <NewProjectDialog store={store} onClose={() => setAdding(false)} />}
      {del.dialog}

      {notice && (
        <div className={`toast ${notice}`} role="status">
          {notice === 'ready' ? (
            <>
              <span>完成として保存しました。「編む」から編みはじめられます。</span>
              <button className="btn" onClick={() => store.open(saved.id, 'knit')}>編む画面へ</button>
            </>
          ) : <span>下書きとして保存しました。「描く」の一覧に入っています。</span>}
          <button className="btn ghost" onClick={() => setNotice(null)} aria-label="閉じる">×</button>
        </div>
      )}

      <header className="pageHead row">
        <div className="nameEdit">
          <label htmlFor="pname" className="sub small">作品名</label>
          <input id="pname" value={p.name} onChange={e => change({ name: e.target.value })} />
          <div className="materials">
            <label className="mat">
              <span className="sub small">かぎ針</span>
              <select value={p.hook ?? ''} onChange={e => change({ hook: e.target.value || undefined })}>
                <option value="">えらぶ</option>
                {HOOKS.map(h => <option key={h.v} value={h.v}>{hookLabel(h.v)}</option>)}
              </select>
            </label>
            <label className="mat grow">
              <span className="sub small">糸</span>
              <input value={p.yarn ?? ''} placeholder="例：コットン並太・ピンクと白・各1玉" onChange={e => change({ yarn: e.target.value || undefined })} />
            </label>
          </div>
        </div>
        <div className="seg two" role="tablist" aria-label="表示の切りかえ">
          <button role="tab" aria-selected={tab === 'chart'} aria-pressed={tab === 'chart'} onClick={() => setTab('chart')}>編み図</button>
          <button role="tab" aria-selected={tab === 'memo'} aria-pressed={tab === 'memo'} onClick={() => setTab('memo')}>
            手書きメモ{p.sketch?.length ? ' ●' : ''}
          </button>
        </div>
      </header>

      {tab === 'memo' ? (
        <SketchPad strokes={p.sketch ?? []} onChange={sketch => change({ sketch })} />
      ) : (
      <div className="split">
        <section className="chartBox">
          <Chart project={p} mode="edit" sel={sel} pick={pick} onTap={(r, i) => { setSel(r); setPick(isFoundation(p, r) ? -1 : i) }}
            onContext={removeAt} />
          <p className="sub small center">記号をタップすると、その段と目を選べます。右クリックで消せます。</p>
        </section>

        <div className="panel">
          <section className="card stack">
            {p.shape === 'round' ? (
              <label className="check"><input type="checkbox" checked={p.ring} onChange={e => change({ ring: e.target.checked })} />わの作り目から始める</label>
            ) : p.shape === 'oval' ? (
              <p className="sub small">楕円編み：作り目の鎖の片側を編み、端で向きを変えて反対側も編み、ぐるっと1周します。</p>
            ) : (
              <p className="sub small">往復編み：段ごとに編み地を裏返して、右→左、左→右と交互に編みます。</p>
            )}

            <div className="chips" role="group" aria-label="段を選ぶ">
              {p.rows.map((_, r) => (
                <button key={r} className="chip" aria-pressed={r === sel} onClick={() => { setSel(r); setPick(-1) }}>{rowLabel(p, r)}</button>
              ))}
              <button className="chip add" onClick={() => {
                // 新しい段は、前の段と同じ糸の色で始める
                edit((rows, colors) => { rows.push(['ch']); colors.push(colors[colors.length - 1] ?? null) }, -1); setSel(p.rows.length)
              }}>＋ 段を追加</button>
            </div>

            <div className="rowInfo">
              <b>{rowLabel(p, sel)}・{count}目</b>
              <span className="plus">{prev == null ? (F ? '作り目' : '1段目') : `${count - prev >= 0 ? '＋' : '−'}${Math.abs(count - prev)}目`}</span>
            </div>
            <YarnColor value={rowColor(p, sel)} onChange={c => edit((_, colors) => { colors[sel] = c })} />

            {!F && prev != null && p.shape === 'oval' && sel === 1 ? (
              <p className="ok">1段目は作り目の両側に編みます。目安は、作り目{prev}目の両側（{prev * 2}目分）＋両端の増し目です。</p>
            ) : !F && prev != null && (used === prev
              ? <p className="ok">{rowLabel(p, sel - 1)}の{prev}目を、ちょうど全部使っています</p>
              : <p className="warn">{rowLabel(p, sel - 1)}は{prev}目ですが、{used}目分{used > prev ? '使っています（使いすぎ）' : 'しか使っていません'}。編み入れ・一度の数を確かめましょう</p>)}

            {F ? (
              <>
                <div className="stepper" role="group" aria-label="作り目の鎖の数">
                  <span>作り目の鎖</span>
                  <button aria-label="減らす" disabled={row.length <= 1} onClick={() => edit(rows => { rows[0].pop() })}>−</button>
                  <output>{row.length}</output>
                  <button aria-label="増やす" onClick={() => edit(rows => { rows[0].push('ch') })}>＋</button>
                  <span>目</span>
                </div>
                <p className="sub small">作り目は鎖編みだけで作ります。作りたい幅の分だけ鎖を編みましょう。</p>
              </>
            ) : (
              <>
                <div className="strip" aria-label="この段の目（タップで選択、右クリックで消す）">
                  {row.length ? row.map((s, i) => (
                    <button key={i} aria-pressed={i === pick} title={describe(s).name} aria-label={`${i + 1}目め ${describe(s).name}`}
                      onClick={() => setPick(pick === i ? -1 : i)}
                      onContextMenu={e => { e.preventDefault(); removeAt(sel, i) }}
                      className={rowColor(p, sel) && isLight(rowColor(p, sel)!) ? 'light' : undefined}
                      style={rowColor(p, sel) ? { color: rowColor(p, sel)! } : undefined}><StitchIcon s={s} size={36} /></button>
                  )) : <span className="sub small">下の記号をタップして目を追加しましょう</span>}
                </div>
                <StitchEditor row={row} pick={pick}
                  set={v => edit(rows => { rows[sel][pick] = v })}
                  dup={() => edit(rows => { rows[sel].splice(pick + 1, 0, rows[sel][pick]) }, pick + 1)}
                  rm={() => edit(rows => { rows[sel].splice(pick, 1) })} />
              </>
            )}

            <div className="acts">
              <button className="btn" disabled={!undo.length} onClick={() => {
                const last = undo[undo.length - 1]
                setUndo(u => u.slice(0, -1))
                change({ rows: last.rows, rowColors: last.rowColors, cur: clampCur(last.rows, p.cur) })
                setSel(s => Math.min(s, last.rows.length - 1)); setPick(-1)
              }}>元に戻す</button>
              {!F && <button className="btn" disabled={!row.length} onClick={() => edit(rows => { rows[sel].pop() }, -1)}>最後の目を消す</button>}
              {!F && <button className="btn" disabled={p.rows.length <= 1} onClick={() => {
                edit((rows, colors) => { rows.splice(sel, 1); colors.splice(sel, 1) }, -1); setSel(s => Math.max(0, s - 1))
              }}>この段を削除</button>}
            </div>
          </section>

          {!F && (
            <div className="palette" role="group" aria-label="目を追加する">
              {PALETTE.map(t => (
                <button key={t} onClick={() => edit(rows => { rows[sel].push(t) }, row.length)}>
                  <StitchIcon s={t} size={40} /><span>{BASE[t].name}</span>
                </button>
              ))}
            </div>
          )}
          <p className="sub small">
            {p.shape === 'oval'
              ? '楕円をきれいに広げるには、両端のカーブで目を増やします。細編みなら、毎段、両端に3目ずつ増やすのが目安です。'
              : p.shape === 'flat'
              ? '立ち上がりの鎖は、細編みなら1目、中長編みなら2目、長編みなら3目が目安です。'
              : '細編みで平らな円を編むときは、毎段6目ずつ増やすのが目安です。増えが足りないと器の形に、多すぎると波打ちます。'}
          </p>
        </div>
      </div>
      )}
    </div>
  )
}

function StitchEditor({ row, pick, set, dup, rm }: { row: string[]; pick: number; set: (s: string) => void; dup: () => void; rm: () => void }) {
  if (pick < 0 || pick >= row.length) {
    return <p className="sub small">並んでいる目をタップすると、「同じ目に何回編み入れるか」「何目を一度にするか」を変えられます。</p>
  }
  const s = row[pick], o = parse(s), info = describe(s)
  const can = MULTI.includes(o.t)
  const mode = o.n > 1 ? 'inc' : o.tog > 1 ? 'tog' : 'one'
  const k = Math.max(o.n, o.tog)
  const setMode = (m: 'one' | 'inc' | 'tog') => {
    const kk = Math.max(k, 2)
    set(encode({ t: o.t, n: m === 'inc' ? kk : 1, tog: m === 'tog' ? kk : 1 }))
  }
  const setK = (d: number) => {
    const kk = Math.min(MAX_N, Math.max(2, k + d))
    set(encode({ t: o.t, n: mode === 'inc' ? kk : 1, tog: mode === 'tog' ? kk : 1 }))
  }
  return (
    <div className="editor">
      <div className="editorHead">
        <span className="editorSym"><StitchIcon s={s} size={44} /></span>
        <div><b>{info.name}</b><div className="sub small">{info.heightNote}</div></div>
      </div>
      {can ? (
        <>
          <div className="seg" role="group" aria-label="編み方">
            <button aria-pressed={mode === 'one'} onClick={() => setMode('one')}>1目に1回</button>
            <button aria-pressed={mode === 'inc'} onClick={() => setMode('inc')}>編み入れ</button>
            <button aria-pressed={mode === 'tog'} onClick={() => setMode('tog')}>一度</button>
          </div>
          {mode !== 'one' && (
            <div className="stepper" role="group" aria-label={mode === 'inc' ? '同じ目に編む数' : 'まとめる目の数'}>
              <span>{mode === 'inc' ? '同じ目に' : 'まとめる目'}</span>
              <button aria-label="減らす" disabled={k <= 2} onClick={() => setK(-1)}>−</button>
              <output>{k}</output>
              <button aria-label="増やす" disabled={k >= MAX_N} onClick={() => setK(1)}>＋</button>
              <span>目</span>
            </div>
          )}
        </>
      ) : <p className="sub small">{info.name}には編み入れ・一度はありません。</p>}
      <div className="acts">
        <button className="btn" onClick={rm}>この目を消す</button>
        <button className="btn" onClick={dup}>同じ目をもう1つ</button>
      </div>
    </div>
  )
}

function clampCur(rows: string[][], cur: Project['cur']): Project['cur'] {
  if (cur.r >= rows.length) return { r: Math.max(0, rows.length - 1), i: 0 }
  if (cur.i > rows[cur.r].length) return { r: cur.r, i: 0 }
  return cur
}

/** 段ごとの糸の色。毛糸によくある色と、じぶんで選ぶ色 */
const YARNS = [
  { c: '#FFFFFF', n: 'しろ' }, { c: '#F2B8C6', n: 'ピンク' }, { c: '#E0687F', n: 'ローズ' }, { c: '#F3D27A', n: 'きいろ' },
  { c: '#9CCFB4', n: 'ミント' }, { c: '#8DB4E2', n: 'みずいろ' }, { c: '#B9A3D8', n: 'ラベンダー' }, { c: '#B48A6A', n: 'ベージュ' },
  { c: '#6B5A64', n: 'こげ茶' },
]

function YarnColor({ value, onChange }: { value: string | null; onChange: (c: string | null) => void }) {
  const custom = value && !YARNS.some(y => y.c.toLowerCase() === value.toLowerCase()) ? value : null
  return (
    <div className="yarnRow" role="group" aria-label="この段の糸の色">
      <span className="sub small">この段の糸の色</span>
      <div className="toolGroup">
        <button className="swatch none" aria-label="色なし" title="色なし" aria-pressed={!value} onClick={() => onChange(null)} />
        {YARNS.map(y => (
          <button key={y.c} className="swatch" aria-label={y.n} title={y.n} aria-pressed={value?.toLowerCase() === y.c.toLowerCase()}
            style={{ background: y.c }} onClick={() => onChange(y.c)} />
        ))}
        <label className={`swatch custom ${custom ? 'on' : ''}`} title="じぶんで色を選ぶ">
          <span className="customDot" style={{ background: custom ?? '#ffffff' }} />
          <input type="color" aria-label="じぶんで色を選ぶ" value={custom ?? '#cfa0c0'} onChange={e => onChange(e.target.value)} />
        </label>
      </div>
    </div>
  )
}

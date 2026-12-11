import type { Store } from '../App'
import Chart from '../components/Chart'
import { Avatar } from '../components/Account'
import { Thumb } from '../components/Photo'
import Icon from '../components/Icons'
import { describe } from '../model/stitch'
import { isReady, progress, rowCount, rowLabel, sampleRound, type Project } from '../model/project'
import NewProject from './NewProject'
import { useConfirmDelete } from '../components/ConfirmDelete'
import type { MouseEvent } from 'react'

export function StatusBadge({ p }: { p: Project }) {
  if (p.sample) return <span className="badges"><span className="badge sample">見本</span><Status p={p} /></span>
  return <Status p={p} />
}

function Status({ p }: { p: Project }) {
  if (!isReady(p)) return <span className="badge draft">下書き</span>
  const pr = progress(p)
  if (pr.finished) return <span className="badge mint">編み終わり</span>
  if (pr.done === 0) return <span className="badge plain">これから</span>
  return <span className="badge yellow">{rowLabel(p, p.cur.r)}まで</span>
}

export function WorkCard({ p, store, onContext }: { p: Project; store: Store; onContext?: (e: MouseEvent) => void }) {
  return (
    <button className="workCard" onClick={() => store.open(p.id, !isReady(p) || progress(p).finished ? 'draw' : 'knit')}
      onContextMenu={onContext} title={onContext ? '右クリックで削除' : undefined}>
      <span className="workThumb"><Thumb p={p} /></span>
      <span className="workName">{p.name}</span>
      <StatusBadge p={p} />
    </button>
  )
}

export default function Home({ store }: { store: Store }) {
  const del = useConfirmDelete(store)
  // 見本は「自分の作品」に数えない
  const mine = store.projects.filter(p => !p.sample)
  const first = mine.length === 0
  // 「つづきから」は、自分の作品のうち、完成した編み図で編み終わっていないもの
  const unfinished = mine.filter(p => isReady(p) && !progress(p).finished)
  const cont = store.active && unfinished.includes(store.active) ? store.active : unfinished[0]
  const name = store.account?.profile.name

  return (
    <div className="page">
      <button className="gearTop" onClick={store.openAccount}>
        <Avatar account={store.account} size={30} />{store.account ? store.account.profile.name || 'アカウント' : 'ログイン'}
      </button>
      <header className="pageHead">
        <h1>{first ? (name ? `ようこそ、${name}さん` : 'ようこそ、ひとめへ') : (name ? `おかえりなさい、${name}さん` : 'おかえりなさい')}</h1>
        <p className="sub">
          {first
            ? 'かぎ針編みの編み図を作って、1目ずつ編み進められるアプリです。まずは見本で「編む」をためすか、「新しく作る」からはじめましょう。'
            : unfinished.length ? `編みかけの作品が${unfinished.length}つあります。つづきからはじめましょう。` : '新しい作品をはじめましょう。'}
        </p>
      </header>

      <div className="homeTop">
        {cont ? <ContinueCard p={cont} store={store} /> : first ? <TryCard store={store} /> : (
          <section className="card empty">
            <h2>編みかけの作品はありません</h2>
            <p className="sub">右の「新しく作る」から、最初の編み図を作りましょう。</p>
          </section>
        )}
        <section aria-labelledby="newTitle" className="newCol">
          <h2 id="newTitle" className="secTitle">新しく作る</h2>
          <NewProject store={store} />
        </section>
      </div>

      <section aria-labelledby="recentTitle" className="recent">
        <div className="secRow">
          <h2 id="recentTitle" className="secTitle">{first ? '見本の作品' : '最近の作品'}</h2>
          <div className="acts">
            {store.projects.some(p => p.photoAt) && (
              <a href="#album" className="more" onClick={e => { e.preventDefault(); store.go('album') }}><Icon name="camera" size={18} />アルバムを見る</a>
            )}
            <a href="#works" className="more" onClick={e => { e.preventDefault(); store.go('works') }}>すべて見る<Icon name="arrow" size={18} /></a>
          </div>
        </div>
        <div className="workGrid">
          {/* 自分の作品があれば自分の作品だけ。まだなければ見本を見せる */}
          {(first ? store.projects : mine).slice(0, 4).map(p => <WorkCard key={p.id} p={p} store={store} onContext={del.ask(p)} />)}
        </div>
        {first && store.projects.length > 0 && (
          <p className="sub small">見本は、使い方を見るためのものです。いらなくなったら、右クリックか作品一覧の「削除」で消せます。</p>
        )}
      </section>
      {del.dialog}
    </div>
  )
}

function ContinueCard({ p, store }: { p: Project; store: Store }) {
  const pr = progress(p)
  const row = p.rows[p.cur.r] ?? []
  const next = row[p.cur.i]
  return (
    <section className="card continue" aria-label="つづきから">
      <div className="continuePic"><Chart project={p} mode="knit" label={`${p.name}の編み図`} /></div>
      <div className="continueBody">
        <span className="badge yellow">つづきから</span>
        <h2 className="workTitle">{p.name}</h2>
        <div className="where"><b>{rowLabel(p, p.cur.r)}</b><span>{p.cur.i + 1}／{row.length}手順・この段{rowCount(p, p.cur.r)}目</span></div>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pr.ratio * 100)}>
          <b style={{ width: `${pr.ratio * 100}%` }} />
        </div>
        <p className="sub small">全体の{Math.round(pr.ratio * 100)}%{next ? `・次は${describe(next).name}` : ''}</p>
        <button className="btn primary big" onClick={() => store.open(p.id, 'knit')}>
          <Icon name="knit" size={22} />つづきを編む
        </button>
      </div>
    </section>
  )
}

/** はじめての人へ：見本で「編む」をためしてもらう */
function TryCard({ store }: { store: Store }) {
  const sample = store.projects.find(p => p.sample && p.shape === 'round')
  const preview = sample ?? sampleRound()
  return (
    <section className="card continue" aria-label="見本でためす">
      <div className="continuePic"><Chart project={{ ...preview, cur: { r: 0, i: 0 } }} mode="view" label="見本の編み図" /></div>
      <div className="continueBody">
        <span className="badge sample">見本</span>
        <h2 className="workTitle">まずは見本で、編んでみましょう</h2>
        <p className="sub">細編みと長編みのコースターです。編み図を見ながら、「1目すすむ」で1目ずつ進められます。わからない記号は、その場で編み方が出ます。</p>
        <button className="btn primary big" onClick={() => (sample ? store.open(sample.id, 'knit') : store.add({ ...sampleRound(), cur: { r: 0, i: 0 } }, 'knit'))}>
          <Icon name="knit" size={22} />見本で編んでみる
        </button>
      </div>
    </section>
  )
}

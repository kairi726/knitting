import { useState } from 'react'
import type { Store } from '../App'
import Icon from '../components/Icons'
import { PhotoViewer, Thumb } from '../components/Photo'
import { hookLabel, isReady, newId, progress, shapeLabel, type Project } from '../model/project'
import { StatusBadge } from './Home'

type Filter = 'all' | 'draft' | 'ready'

export default function Works({ store, view }: { store: Store; view: 'list' | 'album' }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [confirming, setConfirming] = useState<string | null>(null)
  const [viewing, setViewing] = useState<string | null>(null)
  const viewed = store.projects.find(p => p.id === viewing)
  const list = store.projects.filter(p => filter === 'all' || (filter === 'ready') === isReady(p))
  const photos = store.projects.filter(p => p.photoAt).sort((a, b) => (b.photoAt ?? 0) - (a.photoAt ?? 0))

  return (
    <div className="page">
      <header className="pageHead row">
        <div><h1>作品一覧</h1><p className="sub">{store.projects.length}作品{photos.length ? `・写真${photos.length}枚` : ''}</p></div>
        <div className="seg two" role="tablist" aria-label="見方の切りかえ">
          <button role="tab" aria-selected={view === 'list'} aria-pressed={view === 'list'} onClick={() => store.go('works')}>リスト</button>
          <button role="tab" aria-selected={view === 'album'} aria-pressed={view === 'album'} onClick={() => store.go('album')}>アルバム</button>
        </div>
      </header>

      {view === 'album' ? (
        photos.length === 0 ? (
          <section className="card empty albumEmpty">
            <span className="albumEmptyIcon"><Icon name="camera" size={40} /></span>
            <h2>まだ写真がありません</h2>
            <p className="sub">編み終わったら、できあがりの写真を撮ってここに飾りましょう。リストの作品の絵をタップしても、写真をのせられます。</p>
            <button className="btn" onClick={() => store.go('works')}>リストを見る</button>
          </section>
        ) : (
          <div className="album">
            {photos.map(p => (
              <button key={p.id} className="albumTile" onClick={() => setViewing(p.id)} aria-label={`${p.name}の写真を見る`}>
                <Thumb p={p} />
                <span className="albumCap"><b>{p.name}</b><span>{new Date(p.photoAt!).toLocaleDateString('ja-JP')}</span></span>
              </button>
            ))}
          </div>
        )
      ) : (<>
      <div className="seg narrow filter" role="group" aria-label="絞り込み">
        {([['all', 'すべて'], ['draft', '下書き'], ['ready', '完成']] as const).map(([k, l]) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>

      {list.length === 0 ? (
        <section className="card empty">
          <h2>ここに作品が並びます</h2>
          <p className="sub">ホームの「新しく作る」から編み図を作りましょう。</p>
          <button className="btn primary" onClick={() => store.go('home')}>ホームへ</button>
        </section>
      ) : (
        <div className="worksGrid">
          {list.map(p => (
            <article key={p.id} className="card workItem" title="右クリックで削除"
              onContextMenu={e => { e.preventDefault(); setConfirming(p.id) }}>
              <button className="workThumb big photoSlot" onClick={() => setViewing(p.id)}
                aria-label={p.photoAt ? `${p.name}の写真を見る` : `${p.name}に写真をのせる`}>
                <Thumb p={p} />
                {!p.photoAt && <span className="addPhoto"><Icon name="camera" size={16} />写真をのせる</span>}
              </button>
              <div className="workMeta">
                <h2 className="workName">{p.name}</h2>
                <StatusBadge p={p} />
              </div>
              <p className="sub small">{shapeLabel(p)}・{p.rows.length}段・{p.hook ? `${hookLabel(p.hook)}・` : ''}{new Date(p.updatedAt).toLocaleDateString('ja-JP')}</p>
              {confirming === p.id ? (
                <div className="confirm">
                  <span>「{p.name}」を削除しますか？元に戻せません。</span>
                  <div className="acts">
                    <button className="btn danger" onClick={() => { store.remove(p.id); setConfirming(null) }}>削除する</button>
                    <button className="btn" onClick={() => setConfirming(null)}>やめる</button>
                  </div>
                </div>
              ) : (
                <div className="acts">
                  {isReady(p)
                    ? <button className="btn primary" onClick={() => store.open(p.id, 'knit')}>{progress(p).done ? '続きを編む' : '編む'}</button>
                    : <button className="btn primary" onClick={() => store.open(p.id, 'draw')}>続きを描く</button>}
                  {isReady(p) && <button className="btn" onClick={() => store.open(p.id, 'draw')}>描く</button>}
                  <button className="btn" onClick={() => store.add(copyOf(p))}>複製</button>
                  <button className="btn ghost" onClick={() => setConfirming(p.id)}>削除</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      </>)}
      {viewed && <PhotoViewer p={viewed} store={store} onClose={() => setViewing(null)} />}
    </div>
  )
}

const copyOf = (p: Project): Project => ({
  ...p, id: newId(), name: `${p.name}のコピー`, status: 'draft', photoAt: undefined, sample: undefined, rows: p.rows.map(r => [...r]), cur: { r: 0, i: 0 }, updatedAt: Date.now(),
})

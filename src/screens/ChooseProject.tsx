import { useEffect } from 'react'
import type { Screen, Store } from '../App'
import { Thumb } from '../components/Photo'
import Icon from '../components/Icons'
import { useConfirmDelete } from '../components/ConfirmDelete'
import { isReady } from '../model/project'
import { StatusBadge } from './Home'
import NewProject from './NewProject'

/** 作品をまだ選んでいないときの「どれにする？」画面 */
export default function ChooseProject({ store, screen }: { store: Store; screen: Screen }) {
  const verb = screen === 'knit' ? '編みます' : '描きます'
  // 「編む」には完成した編み図だけ。下書きは「描く」で続きを作る
  const list = screen === 'knit' ? store.projects.filter(isReady) : store.projects
  const drafts = store.projects.length - list.length
  const del = useConfirmDelete(store)
  return (
    <div className="page">
      <header className="pageHead">
        <h1>どの作品を{verb}か？</h1>
        <p className="sub">
          {list.length ? '作品を選ぶか、新しく作りましょう。' : screen === 'knit' ? '完成した編み図がまだありません。「描く」で編み図を作って「完成」を押すと、ここに出てきます。' : '作品がまだありません。はじめ方を選んでください。'}
          {screen === 'knit' && drafts > 0 && <> 下書きが{drafts}つあります（「描く」で続きを作れます）。</>}
        </p>
      </header>
      {screen === 'knit' && (
        <button className="counterCard" onClick={() => store.go('counter')}>
          <Icon name="counter" size={28} />
          <span className="newText"><b>編み図なしで、カウンターだけ使う</b><span>本や動画を見ながら編むときに、段と目を数えます</span></span>
          <Icon name="arrow" size={20} />
        </button>
      )}
      {list.length > 0 && (
        <div className="workGrid">
          {list.map(p => (
            <button key={p.id} className="workCard" onClick={() => store.open(p.id, screen)}
              onContextMenu={del.ask(p)} title="右クリックで削除">
              <span className="workThumb"><Thumb p={p} /></span>
              <span className="workName">{p.name}</span>
              <StatusBadge p={p} />
            </button>
          ))}
        </div>
      )}
      <section className="stack" aria-labelledby="chooseNew">
        <h2 id="chooseNew" className="secTitle">新しく作る</h2>
        <NewProject store={store} layout="row" />
      </section>
      {del.dialog}
    </div>
  )
}

/** 右上の＋から開く「新しく作る」 */
export function NewProjectDialog({ store, onClose }: { store: Store; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="newDlg" onClick={e => e.stopPropagation()}>
        <div className="secRow">
          <h2 id="newDlg" className="secTitle">新しい編み図を描く</h2>
          <button className="btn ghost" onClick={onClose}>閉じる</button>
        </div>
        <NewProject store={store} layout="row" />
      </div>
    </div>
  )
}

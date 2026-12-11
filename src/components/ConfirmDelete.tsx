import { useEffect, useState, type MouseEvent } from 'react'
import type { Store } from '../App'
import type { Project } from '../model/project'

/**
 * カードを右クリックしたときの「削除しますか？」。
 * const del = useConfirmDelete(store) → カードに onContextMenu={del.ask(p)}、画面の最後に {del.dialog}
 */
export function useConfirmDelete(store: Store) {
  const [target, setTarget] = useState<Project | null>(null)

  useEffect(() => {
    if (!target) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setTarget(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [target])

  const ask = (p: Project) => (e: MouseEvent) => { e.preventDefault(); setTarget(p) }

  const dialog = target && (
    <div className="scrim" onClick={() => setTarget(null)}>
      <div className="dialog small" role="alertdialog" aria-modal="true" aria-labelledby="delTitle" aria-describedby="delText"
        onClick={e => e.stopPropagation()}>
        <h2 id="delTitle" className="secTitle">「{target.name}」を削除しますか？</h2>
        <p id="delText" className="sub">
          編み図{target.sketch?.length ? '、手書きメモ' : ''}{target.photoAt ? '、完成写真' : ''}もいっしょに消えます。元に戻せません。
        </p>
        <div className="acts end">
          <button className="btn" autoFocus onClick={() => setTarget(null)}>やめる</button>
          <button className="btn danger" onClick={() => { store.remove(target.id); setTarget(null) }}>削除する</button>
        </div>
      </div>
    </div>
  )

  return { ask, dialog }
}

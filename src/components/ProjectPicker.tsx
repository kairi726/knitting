import { useEffect, useRef, useState } from 'react'
import type { Screen, Store } from '../App'
import { isReady, type Project } from '../model/project'
import { StatusBadge } from '../screens/Home'
import Chart from './Chart'
import Icon from './Icons'

/** 左上の「作品を切りかえる」ボタン */
export default function ProjectPicker({ store, current, screen }: { store: Store; current: Project; screen: Screen }) {
  const [open, setOpen] = useState(false)
  // 「編む」には完成した編み図だけを出す
  const list = screen === 'knit' ? store.projects.filter(isReady) : store.projects
  const box = useRef<HTMLDivElement>(null)

  // 外側をクリック／Escで閉じる
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div className="picker" ref={box}>
      <button className="pickerBtn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span className="pickerLabel">作品</span>
        <span className="pickerName">{current.name}</span>
        <Icon name="chevron" size={18} />
      </button>
      {open && (
        <ul className="pickerList" role="listbox" aria-label="作品を選ぶ">
          {list.map(p => (
            <li key={p.id}>
              <button role="option" aria-selected={p.id === current.id} onClick={() => { store.open(p.id, screen); setOpen(false) }}>
                <span className="pickerThumb"><Chart project={p} mode="view" label="" /></span>
                <span className="pickerText"><b>{p.name}</b><StatusBadge p={p} /></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** 作品を閉じて「どの作品？」の画面に戻るボタン */
export function BackButton({ store, label }: { store: Store; label: string }) {
  return (
    <button className="backBtn" onClick={store.close}>
      <Icon name="back" size={20} /><span>{label}</span>
    </button>
  )
}

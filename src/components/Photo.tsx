import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Store } from '../App'
import type { Project } from '../model/project'
import { deletePhoto, getPhoto, putPhoto, shrink } from '../model/photos'
import Chart from './Chart'
import Icon from './Icons'

/** 作品の写真を読みこんで、表示用のURLを返す（なければ null） */
export function usePhoto(p: Project) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!p.photoAt) { setUrl(null); return }
    let alive = true, made: string | null = null
    getPhoto(p.id).then(b => {
      if (!alive || !b) return
      made = URL.createObjectURL(b)
      setUrl(made)
    }).catch(() => setUrl(null))
    return () => { alive = false; if (made) URL.revokeObjectURL(made) }
  }, [p.id, p.photoAt])
  return url
}

/** カードの絵：写真があれば写真、なければ編み図 */
export function Thumb({ p }: { p: Project }) {
  const url = usePhoto(p)
  return url
    ? <img className="thumbPhoto" src={url} alt={`${p.name}の写真`} />
    : <Chart project={p} mode="view" label={`${p.name}の編み図`} />
}

/** 写真を撮る／選ぶボタン。スマホではカメラが開く */
export function PhotoButton({ p, store, className = 'btn', children }: { p: Project; store: Store; className?: string; children?: ReactNode }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true); setError('')
    try {
      await putPhoto(p.id, await shrink(file))
      store.update({ ...p, photoAt: Date.now() })
    } catch {
      setError('写真を保存できませんでした。別の写真でためしてください。')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <>
      <button className={className} disabled={busy} onClick={() => input.current?.click()}>
        <Icon name="camera" size={20} />
        {busy ? '保存しています…' : children ?? (p.photoAt ? '写真を変える' : '写真をのせる')}
      </button>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden
        onChange={e => onFile(e.target.files?.[0])} />
      {error && <p className="warn" role="alert">{error}</p>}
    </>
  )
}

/** 写真を大きく見る（写真と編み図を並べる） */
export function PhotoViewer({ p, store, onClose }: { p: Project; store: Store; onClose: () => void }) {
  const url = usePhoto(p)
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const remove = async () => {
    await deletePhoto(p.id)
    store.update({ ...p, photoAt: undefined })
    onClose()
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog viewer" role="dialog" aria-modal="true" aria-labelledby="viewerTitle" onClick={e => e.stopPropagation()}>
        <div className="secRow">
          <h2 id="viewerTitle" className="secTitle">{p.name}</h2>
          <button className="btn ghost" onClick={onClose}>閉じる</button>
        </div>
        <div className="viewerBody">
          <figure className="viewerPhoto">
            {url ? <img src={url} alt={`${p.name}の写真`} /> : <span className="sub">写真はまだありません</span>}
          </figure>
          <figure className="viewerChart"><Chart project={p} mode="view" label={`${p.name}の編み図`} /></figure>
        </div>
        <div className="acts end">
          {confirm ? (
            <>
              <span className="warnText">写真を消しますか？元に戻せません。</span>
              <button className="btn" onClick={() => setConfirm(false)}>やめる</button>
              <button className="btn danger" onClick={remove}>消す</button>
            </>
          ) : (
            <>
              {p.photoAt && <button className="btn ghost" onClick={() => setConfirm(true)}>写真を消す</button>}
              <PhotoButton p={p} store={store} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

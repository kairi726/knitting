import { useEffect } from 'react'
import type { Settings } from '../settings'

/** 設定：左利きモード */
export default function SettingsDialog({ settings, onChange, onClose }: {
  settings: Settings; onChange: (s: Settings) => void; onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog settings" role="dialog" aria-modal="true" aria-labelledby="setTitle" onClick={e => e.stopPropagation()}>
        <div className="secRow">
          <h2 id="setTitle" className="secTitle">設定</h2>
          <button className="btn ghost" onClick={onClose}>閉じる</button>
        </div>

        <section className="setBlock">
          <label className="switchRow">
            <span>
              <b>左利きモード</b>
              <span className="sub small">編み図を左右反転して表示します。左手でかぎ針を持つ人は、編み進む向きが右利きの人と反対になるためです。</span>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={settings.leftHanded}
              onChange={e => onChange({ ...settings, leftHanded: e.target.checked })} />
          </label>
        </section>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  authMessage, avatarFrom, loginWithEmail, loginWithGoogle, logout, resetPassword, saveProfile, signUpWithEmail, type Account,
} from '../cloud'
import { firebaseReady } from '../firebase-config'
import Icon from './Icons'

/** アイコンの丸。写真がなければ名前の1文字目、ログアウト中は人のマーク */
export function Avatar({ account, size = 44 }: { account: Account | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.42 }
  if (!account) return <span className="avatar guest" style={style} aria-hidden="true"><Icon name="user" size={size * 0.55} /></span>
  if (account.profile.photo) return <img className="avatar" style={style} src={account.profile.photo} alt="" referrerPolicy="no-referrer" />
  const ch = (account.profile.name || account.email || '?').trim().charAt(0).toUpperCase()
  return <span className="avatar" style={style} aria-hidden="true">{ch}</span>
}

/** 左下のアイコンを押すと開く：ログイン／会員登録／プロフィール */
export default function AccountDialog({ account, onClose, openSettings }: { account: Account | null; onClose: () => void; openSettings: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog account" role="dialog" aria-modal="true" aria-labelledby="accTitle" onClick={e => e.stopPropagation()}>
        <div className="secRow">
          <h2 id="accTitle" className="secTitle">{account ? 'アカウント' : 'ログイン・会員登録'}</h2>
          <button className="btn ghost" onClick={onClose}>閉じる</button>
        </div>
        {!firebaseReady ? (
          <div className="aiSetup">
            <p>ログインの準備がまだできていません。今は、この端末の中だけで作品が保存されています。</p>
            <p className="sub small">アプリを作った人へ：<code>src/firebase-config.ts</code> に Firebase の設定を入れると、ログインできるようになります。</p>
          </div>
        ) : account ? <ProfileView account={account} onClose={onClose} /> : <LoginView />}
        <button className="btn ghost settingsLink" onClick={() => { onClose(); openSettings() }}>
          <Icon name="gear" size={18} />設定（左利きモードなど）
        </button>
      </div>
    </div>
  )
}

function LoginView() {
  const [tab, setTab] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(''); setInfo('')
    try { await fn() } catch (e) { setError(authMessage(e)) } finally { setBusy(false) }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (tab === 'signup' && !name.trim()) { setError('名前（ニックネーム）を入れてください。'); return }
    if (!email.trim()) { setError('メールアドレスを入れてください。'); return }
    if (pass.length < 6) { setError('パスワードは6文字以上にしてください。'); return }
    run(() => (tab === 'login' ? loginWithEmail(email.trim(), pass) : signUpWithEmail(email.trim(), pass, name.trim())))
  }

  return (
    <div className="stack">
      <p className="sub small">ログインすると、作品がアカウントに保存されて、スマホとパソコンで同じ作品を見られます。ログインしなくても、この端末だけで使えます。</p>
      <button className="btn googleBtn" disabled={busy} onClick={() => run(loginWithGoogle)}>
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Googleでログイン
      </button>
      <div className="orLine"><span>または、メールアドレスで</span></div>
      <div className="seg two" role="tablist" aria-label="ログインか会員登録か">
        <button role="tab" aria-selected={tab === 'login'} aria-pressed={tab === 'login'} onClick={() => { setTab('login'); setError('') }}>ログイン</button>
        <button role="tab" aria-selected={tab === 'signup'} aria-pressed={tab === 'signup'} onClick={() => { setTab('signup'); setError('') }}>はじめて登録する</button>
      </div>
      <form className="stack" onSubmit={submit} noValidate>
        {tab === 'signup' && (
          <label className="mat"><span className="sub small">名前（ニックネーム）</span>
            <input value={name} autoComplete="nickname" onChange={e => setName(e.target.value)} placeholder="例：けいと" /></label>
        )}
        <label className="mat"><span className="sub small">メールアドレス</span>
          <input type="email" value={email} autoComplete="email" onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></label>
        <label className="mat"><span className="sub small">パスワード{tab === 'signup' ? '（6文字以上）' : ''}</span>
          <input type="password" value={pass} autoComplete={tab === 'login' ? 'current-password' : 'new-password'} onChange={e => setPass(e.target.value)} /></label>
        {error && <p className="warn" role="alert">{error}</p>}
        {info && <p className="okBox" role="status">{info}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'お待ちください…' : tab === 'login' ? 'ログイン' : '登録してはじめる'}</button>
        {tab === 'login' && (
          <button type="button" className="btn ghost" disabled={busy} onClick={() => {
            if (!email.trim()) { setError('パスワードを再設定するメールアドレスを、上に入れてください。'); return }
            run(async () => { await resetPassword(email.trim()); setInfo('パスワードを再設定するメールを送りました。メールを確認してください。') })
          }}>パスワードを忘れたとき</button>
        )}
      </form>
    </div>
  )
}

function ProfileView({ account, onClose }: { account: Account; onClose: () => void }) {
  const [name, setName] = useState(account.profile.name)
  // 登録した直後は名前があとから届くので、届いたら入れかえる
  useEffect(() => { setName(account.profile.name) }, [account.profile.name])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const save = async (patch: Partial<Account['profile']>, done: string) => {
    setBusy(true); setMsg(null)
    try { await saveProfile(account.uid, { ...account.profile, ...patch }); setMsg({ ok: true, text: done }) }
    catch { setMsg({ ok: false, text: '保存できませんでした。インターネットにつながっているか確かめてください。' }) }
    finally { setBusy(false) }
  }

  return (
    <div className="stack">
      <div className="profileHead">
        <Avatar account={account} size={88} />
        <div className="stack tight">
          <button className="btn" disabled={busy} onClick={() => file.current?.click()}><Icon name="camera" size={18} />{account.profile.photo ? '写真を変える' : '写真をのせる'}</button>
          {account.profile.photo && <button className="btn ghost" disabled={busy} onClick={() => save({ photo: null }, '写真を外しました。')}>写真を外す</button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={async e => {
            const f = e.target.files?.[0]; e.target.value = ''
            if (!f) return
            try { await save({ photo: await avatarFrom(f) }, '写真を変えました。') } catch { setMsg({ ok: false, text: 'この写真は使えませんでした。別の写真でためしてください。' }) }
          }} />
        </div>
      </div>
      <form className="nameRow" onSubmit={e => { e.preventDefault(); if (name.trim()) save({ name: name.trim() }, '名前を変えました。') }}>
        <label className="mat grow"><span className="sub small">名前（ニックネーム）</span>
          <input value={name} onChange={e => setName(e.target.value)} maxLength={30} /></label>
        <button className="btn" disabled={busy || !name.trim() || name.trim() === account.profile.name}>保存</button>
      </form>
      {account.email && <p className="sub small">ログイン中：{account.email}</p>}
      {msg && <p className={msg.ok ? 'okBox' : 'warn'} role="status">{msg.text}</p>}
      <p className="sub small">作品はアカウントに保存されています。完成写真だけは、それぞれの端末の中に保存されます。</p>
      <button className="btn" onClick={async () => { await logout(); onClose() }}>ログアウト</button>
    </div>
  )
}

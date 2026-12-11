import { useCallback, useEffect, useRef, useState } from 'react'
import Icon, { type IconName } from './components/Icons'
import { loadLocalSaved, loadProjects, saveProjects, type Project } from './model/project'
import { deleteProject, saveProject, uploadProjects, watchProfile, watchProjects, watchUser, type Account } from './cloud'
import AccountDialog, { Avatar } from './components/Account'
import { deletePhoto } from './model/photos'
import Home from './screens/Home'
import Draw from './screens/Draw'
import Knit from './screens/Knit'
import Works from './screens/Works'
import Dictionary from './screens/Dictionary'
import Counter from './screens/Counter'
import Help from './components/Help'
import SettingsDialog from './components/SettingsDialog'
import { SettingsContext, loadSettings, saveSettings, type Settings } from './settings'

/**
 * album は作品一覧の「アルバム」の見方（サイドバーでは作品一覧として光る）
 * counter は編み図なしの段数カウンター（サイドバーでは編むとして光る）
 */
export type Screen = 'home' | 'draw' | 'knit' | 'counter' | 'works' | 'album' | 'dict'

const NAV: { id: Screen; label: string; icon: IconName }[] = [
  { id: 'home', label: 'ホーム', icon: 'home' },
  { id: 'draw', label: '描く', icon: 'draw' },
  { id: 'knit', label: '編む', icon: 'knit' },
  { id: 'works', label: '作品一覧', icon: 'list' },
  { id: 'dict', label: 'じてん', icon: 'dict' },
]

const screenFromHash = (): Screen => {
  const h = location.hash.slice(1)
  if (h === 'album' || h === 'counter') return h
  return (NAV.some(n => n.id === h) ? h : 'home') as Screen
}

/** 「描く」に保存していない変更があるときに、画面を離れる前に呼ばれる */
export interface LeaveGuard {
  save: () => void
}

/** 画面どうしで共有する操作 */
export interface Store {
  projects: Project[]
  active: Project | undefined
  update: (p: Project) => void
  add: (p: Project, goTo?: Screen) => void
  remove: (id: string) => void
  open: (id: string, goTo: Screen) => void
  /** 作品を閉じて「どの作品？」の画面に戻る */
  close: () => void
  go: (s: Screen) => void
  setGuard: (g: LeaveGuard | null) => void
  openSettings: () => void
  openAccount: () => void
  account: Account | null
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadProjects)
  const [activeId, setActiveId] = useState<string | undefined>(() => {
    try { return localStorage.getItem('hitome.active') ?? undefined } catch { return undefined }
  })
  const [screen, setScreen] = useState<Screen>(screenFromHash)
  const guard = useRef<LeaveGuard | null>(null)
  const [pending, setPending] = useState<(() => void) | null>(null)
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [dialog, setDialog] = useState<'settings' | 'account' | null>(null)
  const [account, setAccount] = useState<Account | null>(null)
  /** ログイン中なら uid（作品の保存先をサーバーにする） */
  const uid = useRef<string | null>(null)
  const [mergeOffer, setMergeOffer] = useState<Project[] | null>(null)
  const [syncError, setSyncError] = useState('')
  useEffect(() => { saveSettings(settings) }, [settings])

  // ログインしていないときだけ、この端末に保存する
  useEffect(() => { if (!uid.current) saveProjects(projects) }, [projects])

  // ログイン状態を見はる。ログインしたら、作品とプロフィールをサーバーから読む
  useEffect(() => {
    let stops: (() => void)[] = []
    const stopAll = () => { stops.forEach(f => f()); stops = [] }
    const off = watchUser(user => {
      stopAll()
      if (!user) {
        if (uid.current) { uid.current = null; setProjects(loadProjects()); setActiveId(undefined) }
        setAccount(null)
        return
      }
      uid.current = user.uid
      const fallback = { name: user.displayName ?? user.email?.split('@')[0] ?? '', photo: user.photoURL ?? null }
      setAccount({ uid: user.uid, email: user.email, profile: fallback })
      stops.push(watchProfile(user.uid, fallback, profile => setAccount({ uid: user.uid, email: user.email, profile })))
      stops.push(watchProjects(user.uid, list => { setProjects(list); setSyncError('') },
        () => setSyncError('作品をサーバーから読みこめませんでした。Firestore のルールを確かめてください。')))
      // はじめてログインしたとき：この端末の作品をアカウントに入れるか聞く
      const local = loadLocalSaved()
      let asked = false
      try { asked = localStorage.getItem(`hitome.merged.${user.uid}`) === '1' } catch { /* noop */ }
      if (local.length && !asked) setMergeOffer(local)
    })
    return () => { stopAll(); off() }
  }, [])

  /** ログイン中ならサーバーにも保存する */
  const persist = (p: Project) => {
    if (uid.current) saveProject(uid.current, p).catch(() => setSyncError('作品をサーバーに保存できませんでした。インターネットとFirestore のルールを確かめてください。'))
  }
  const finishMerge = async (upload: boolean) => {
    const id = uid.current, list = mergeOffer
    setMergeOffer(null)
    if (!id) return
    try { localStorage.setItem(`hitome.merged.${id}`, '1') } catch { /* noop */ }
    if (upload && list) await uploadProjects(id, list).catch(() => setSyncError('作品をアカウントに入れられませんでした。'))
  }
  useEffect(() => {
    try { if (activeId) localStorage.setItem('hitome.active', activeId); else localStorage.removeItem('hitome.active') } catch { /* noop */ }
  }, [activeId])
  useEffect(() => {
    const onHash = () => setScreen(screenFromHash())
    // 保存していないままタブを閉じようとしたら、ブラウザの確認を出す
    const onUnload = (e: BeforeUnloadEvent) => { if (guard.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('beforeunload', onUnload)
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('beforeunload', onUnload) }
  }, [])

  const goNow = useCallback((s: Screen) => { location.hash = s; setScreen(s); window.scrollTo(0, 0) }, [])
  /** 画面や作品を切りかえる操作は、全部ここを通す */
  const attempt = (fn: () => void) => { if (guard.current) setPending(() => fn); else fn() }

  const sorted = [...projects].sort((a, b) => b.updatedAt - a.updatedAt)
  // 自分で開いた（または作った）作品だけを「今の作品」にする
  const active = projects.find(p => p.id === activeId)

  const store: Store = {
    projects: sorted,
    active,
    go: s => attempt(() => goNow(s)),
    update: p => {
      const q = { ...p, updatedAt: Date.now() }
      setProjects(list => list.map(x => (x.id === q.id ? q : x)))
      persist(q)
    },
    add: (p, goTo) => attempt(() => { setProjects(list => [p, ...list]); persist(p); setActiveId(p.id); if (goTo) goNow(goTo) }),
    remove: id => {
      setProjects(list => list.filter(x => x.id !== id))
      if (uid.current) deleteProject(uid.current, id).catch(() => setSyncError('サーバーの作品を消せませんでした。'))
      void deletePhoto(id)
      if (id === activeId) setActiveId(undefined)
    },
    open: (id, goTo) => attempt(() => { setActiveId(id); goNow(goTo) }),
    close: () => attempt(() => { setActiveId(undefined); window.scrollTo(0, 0) }),
    setGuard: g => { guard.current = g },
    openSettings: () => setDialog('settings'),
    openAccount: () => setDialog('account'),
    account,
  }
  const lit = (id: Screen) => screen === id || (id === 'works' && screen === 'album') || (id === 'knit' && screen === 'counter')

  const leave = (saveFirst: boolean) => {
    const fn = pending
    if (saveFirst) guard.current?.save()
    guard.current = null
    setPending(null)
    fn?.()
  }

  return (
    <SettingsContext.Provider value={settings}>
    <div className={`shell ${settings.leftHanded ? 'lefty' : ''}`}>
      <nav className="nav" aria-label="メインメニュー">
        <div className="logo"><Icon name="yarn" size={38} /><span>ひとめ</span></div>
        {NAV.map(n => (
          <a key={n.id} href={`#${n.id}`} className="navItem" aria-current={lit(n.id) ? 'page' : undefined}
            onClick={e => { e.preventDefault(); store.go(n.id) }}>
            <Icon name={n.icon} size={26} /><span>{n.label}</span>
          </a>
        ))}
        <div className="navSpacer" />
        <button className="navAccount" onClick={() => setDialog('account')}
          aria-label={account ? `アカウント：${account.profile.name || account.email}` : 'ログイン・会員登録'}>
          <Avatar account={account} size={48} />
          <span>{account ? account.profile.name || 'アカウント' : 'ログイン'}</span>
        </button>
      </nav>
      <main className="main">
        {screen === 'home' && <Home store={store} />}
        {screen === 'draw' && <Draw store={store} />}
        {screen === 'knit' && <Knit store={store} />}
        {screen === 'counter' && <Counter store={store} />}
        {(screen === 'works' || screen === 'album') && <Works store={store} view={screen === 'album' ? 'album' : 'list'} />}
        {screen === 'dict' && <Dictionary />}
      </main>

      <Help screen={screen} store={store} />
      {dialog === 'settings' && <SettingsDialog settings={settings} onChange={setSettings} onClose={() => setDialog(null)} />}
      {dialog === 'account' && <AccountDialog account={account} onClose={() => setDialog(null)} openSettings={() => setDialog('settings')} />}
      {syncError && (
        <div className="syncError" role="alert">
          <span>{syncError}</span>
          <button className="btn ghost" onClick={() => setSyncError('')} aria-label="閉じる">×</button>
        </div>
      )}
      {mergeOffer && account && (
        <div className="scrim">
          <div className="dialog small" role="alertdialog" aria-modal="true" aria-labelledby="mergeTitle">
            <h2 id="mergeTitle" className="secTitle">この端末の作品を、アカウントに入れますか？</h2>
            <p className="sub">この端末に{mergeOffer.length}つの作品があります。入れると、ほかのスマホやパソコンでも見られるようになります。この端末の中の作品は、そのまま残ります。</p>
            <div className="acts end">
              <button className="btn" onClick={() => finishMerge(false)}>入れない</button>
              <button className="btn primary" autoFocus onClick={() => finishMerge(true)}>{mergeOffer.length}つの作品を入れる</button>
            </div>
          </div>
        </div>
      )}

      {pending && (
        <div className="scrim" onClick={() => setPending(null)}>
          <div className="dialog small" role="alertdialog" aria-modal="true" aria-labelledby="leaveTitle" aria-describedby="leaveText"
            onClick={e => e.stopPropagation()}>
            <h2 id="leaveTitle" className="secTitle">保存しますか？</h2>
            <p id="leaveText" className="sub">この編み図には、まだ保存していない変更があります。</p>
            <div className="acts end">
              <button className="btn ghost" onClick={() => setPending(null)}>キャンセル</button>
              <button className="btn" onClick={() => leave(false)}>保存しないで移動</button>
              <button className="btn primary" autoFocus onClick={() => leave(true)}>保存して移動</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </SettingsContext.Provider>
  )
}

import { useEffect, useState } from 'react'
import type { Screen, Store } from '../App'
import Icon from './Icons'

interface Guide {
  title: string
  steps: string[]
  /** 「やってみる」で開ける画面 */
  actions?: { label: string; to: Screen }[]
}

const GUIDES: Record<Screen, Guide> = {
  home: {
    title: 'ホームの使い方',
    steps: [
      '「つづきから」を押すと、編みかけの作品にすぐ戻れます。',
      '新しく作るときは、丸いものなら「わの作り目から」、四角や楕円なら「鎖の作り目から」を選びます。',
      '左の「じてん」で、記号の意味と編み方を調べられます。',
    ],
    actions: [{ label: '編み図を描く', to: 'draw' }, { label: '記号じてん', to: 'dict' }],
  },
  draw: {
    title: '「描く」の使い方',
    steps: [
      '下の記号のボタンを押すと、選んでいる段の最後に目が足されます。',
      '並んだ目をタップすると、「同じ目に何回編み入れるか」「何目を一度にまとめるか」を変えられます。',
      '1段できたら「＋ 段を追加」。前の段の目をちょうど使えているか、自動でチェックします。',
      '途中でやめるときは「保存」（下書き）。できあがったら「完成」を押すと、「編む」に出てきます。',
      '目を消すときは、目を選んで「この目を消す」。パソコンなら右クリックでも消せます。',
    ],
    actions: [{ label: '記号じてん', to: 'dict' }],
  },
  knit: {
    title: '「編む」の使い方',
    steps: [
      '黄色い丸が、今編む目です。下のカードに編み方が出ます。',
      '1目編んだら「1目すすむ」。まちがえたら「もどる」。',
      '編み図の記号をタップすると、その目に移動できます。',
      'わからない記号は、左の「じてん」でくわしい編み方を見られます。',
      '編み図がないときは、「カウンターだけ使う」で段と目を数えられます。',
    ],
    actions: [{ label: 'カウンターを使う', to: 'counter' }],
  },
  counter: {
    title: 'カウンターの使い方',
    steps: [
      '1目編むたびに「＋1目」を押します。',
      '段が終わったら「次の段へ」。編んだ段と目数が記録されます。',
      '「この段の目数」を決めておくと、その数になったときにお知らせします。',
      '押しすぎたら「−1目」、段を進めすぎたら「1段もどす」で直せます。',
    ],
  },
  works: {
    title: '作品一覧の使い方',
    steps: [
      '作った作品がすべて並びます。「下書き」と「完成」で絞りこめます。',
      '絵をタップすると、完成写真をのせたり見たりできます。',
      '「複製」で、同じ編み図をもとに別の作品を作れます。',
      '右上の「アルバム」で、写真だけを並べて見られます。',
    ],
  },
  album: {
    title: 'アルバムの使い方',
    steps: [
      '完成写真をのせた作品が、新しい順に並びます。',
      '写真をタップすると、写真と編み図を並べて見られます。',
      '編み終わったときの「できあがりの写真を撮る」から写真をのせられます。',
    ],
  },
  dict: {
    title: '記号じてんの使い方',
    steps: [
      'かぎ針編みの基本の記号と、編み方の流れが並んでいます。',
      '記号は、JIS（日本の規格）の形を参考にしています。',
      '「高さ」は、鎖編み何目分の高さになるかの目安です。',
    ],
  },
}

const WORDS = [
  { w: '立ち上がり', d: '段の最初に編む鎖のこと。次の段の高さまで糸を持ち上げます。' },
  { w: '編み入れ', d: '前の段の同じ1目に、何回も編むこと。目が増えます。' },
  { w: '一度', d: '前の段の何目かを、まとめて1目にすること。目が減ります。' },
  { w: '作り目', d: '編みはじめの土台。わの作り目と、鎖の作り目があります。' },
]

const SEEN = 'hitome.help.seen'
const seenList = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN) ?? '[]') } catch { return [] } }

/** 右下の「？」。押すと、今の画面の使い方が出る */
export default function Help({ screen, store }: { screen: Screen; store: Store }) {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState<string[]>(seenList)
  const guide = GUIDES[screen]

  // はじめてアプリを開いたときだけ、ホームの使い方を自動で出す
  useEffect(() => { if (seen.length === 0 && screen === 'home') setOpen(true) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open || seen.includes(screen)) return
    const next = [...seen, screen]
    setSeen(next)
    try { localStorage.setItem(SEEN, JSON.stringify(next)) } catch { /* noop */ }
  }, [open, screen, seen])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button className={`helpBtn ${seen.includes(screen) ? '' : 'pulse'}`} aria-label="この画面の使い方" title="この画面の使い方"
        aria-expanded={open} onClick={() => setOpen(o => !o)}>?</button>
      {open && (
        <div className="helpScrim" onClick={() => setOpen(false)}>
          <aside className="helpPanel" role="dialog" aria-modal="true" aria-labelledby="helpTitle" onClick={e => e.stopPropagation()}>
            <div className="secRow">
              <h2 id="helpTitle" className="secTitle">{guide.title}</h2>
              <button className="btn ghost" onClick={() => setOpen(false)} autoFocus>閉じる</button>
            </div>
            <ol className="helpSteps">
              {guide.steps.map((s, k) => <li key={k}>{s}</li>)}
            </ol>
            {guide.actions && (
              <div className="acts">
                {guide.actions.map(a => (
                  <button key={a.to} className="btn" onClick={() => { setOpen(false); store.go(a.to) }}>
                    {a.label}<Icon name="arrow" size={16} />
                  </button>
                ))}
              </div>
            )}
            <details className="words">
              <summary>よく出てくることば</summary>
              <dl>{WORDS.map(x => <div key={x.w}><dt>{x.w}</dt><dd>{x.d}</dd></div>)}</dl>
            </details>
            <p className="sub small">この「？」は、どの画面にもあります。</p>
          </aside>
        </div>
      )}
    </>
  )
}

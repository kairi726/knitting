import { StitchIcon } from '../components/Symbols'
import { BASE, PALETTE, RING } from '../model/stitch'

const EXTRA = [
  { s: 'dc*3', name: '編み入れ', reading: 'あみいれ', note: '目数：＋（回数−1）',
    how: '前の段の同じ1目に、同じ編み方を何回も編みます。記号は根元をそろえて扇形に開きます。細編み・中長編み・長編み・長々編みで使えます。' },
  { s: 'sc/2', name: '一度', reading: 'いちど', note: '目数：−（まとめた目数−1）',
    how: '前の段の何目かに途中まで編み、最後に一度に引き抜いて1目にまとめます。記号は頭をそろえて閉じた形になります。' },
]

export default function Dictionary() {
  const items = [
    { s: 'ring', name: RING.name, reading: RING.reading, note: RING.heightNote, how: RING.how },
    ...PALETTE.map(t => ({ s: t, name: BASE[t].name, reading: BASE[t].reading, note: BASE[t].heightNote, how: BASE[t].how })),
    ...EXTRA,
  ]
  return (
    <div className="page">
      <header className="pageHead"><h1>記号じてん</h1><p className="sub">かぎ針編みの基本の記号と、編み方の流れです。</p></header>
      <div className="dict">
        {items.map(it => (
          <article key={it.s} className="card dictItem">
            <span className="dictSym"><StitchIcon s={it.s} size={64} /></span>
            <div>
              <h2>{it.name}<small>{it.reading}</small></h2>
              <div className="note">{it.note}</div>
              <p>{it.how}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

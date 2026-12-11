// 目（ステッチ）の表し方
// 'dc'   = 長編み1目
// 'dc*3' = 長編み3目編み入れ（同じ目に3回）
// 'sc/2' = 細編み2目一度（2目を1目にまとめる）

export type BaseId = 'ch' | 'sl' | 'sc' | 'hdc' | 'dc' | 'tr'

export interface BaseInfo {
  name: string
  reading: string
  height: number // 編み図上の高さ（px）
  how: string
  heightNote: string
  lastStep?: string // 「一度」で途中まで編むときの止めどころ
}

export const BASE: Record<BaseId, BaseInfo> = {
  ch: { name: '鎖編み', reading: 'くさりあみ', height: 10, heightNote: '高さ：鎖1目',
    how: '針に糸をかけ、針にかかっているループから引き出します。段の最初の「立ち上がり」にも使います。' },
  sl: { name: '引き抜き編み', reading: 'ひきぬきあみ', height: 6, heightNote: '高さ：ほぼなし',
    how: '前の段の目に針を入れ、糸をかけて、目と針のループを一度に引き抜きます。段の終わりをつなぐときに使います。' },
  sc: { name: '細編み', reading: 'こまあみ', height: 13, heightNote: '高さ：鎖1目分', lastStep: '糸を引き出したところ（ループ2本）',
    how: '目に針を入れて糸を引き出し（ループ2本）、もう一度糸をかけて2本を一度に引き抜きます。' },
  hdc: { name: '中長編み', reading: 'ちゅうながあみ', height: 18, heightNote: '高さ：鎖2目分', lastStep: '糸を引き出したところ（ループ3本）',
    how: '針に糸をかけてから目に入れ、糸を引き出します（ループ3本）。糸をかけて3本を一度に引き抜きます。' },
  dc: { name: '長編み', reading: 'ながあみ', height: 24, heightNote: '高さ：鎖3目分', lastStep: '最後の引き抜きの手前（ループ2本）',
    how: '針に糸をかけてから目に入れ、糸を引き出します（ループ3本）。糸をかけて2本引き抜くのを2回くり返します。' },
  tr: { name: '長々編み', reading: 'ながながあみ', height: 30, heightNote: '高さ：鎖4目分', lastStep: '最後の引き抜きの手前（ループ2本）',
    how: '針に糸を2回かけてから目に入れ、糸を引き出します（ループ4本）。糸をかけて2本引き抜くのを3回くり返します。' },
}

export const RING = {
  name: 'わの作り目', reading: 'わのつくりめ', heightNote: '円編みのスタート',
  how: '糸を指に2回巻いて輪を作り、その輪の中に1段目を編み入れます。編み終わったら糸端を引いて輪を締めます。',
}

export const PALETTE: BaseId[] = ['ch', 'sl', 'sc', 'hdc', 'dc', 'tr']
/** 編み入れ・一度ができる編み方 */
export const MULTI: BaseId[] = ['sc', 'hdc', 'dc', 'tr']
export const MAX_N = 9

export interface Stitch { t: BaseId; n: number; tog: number }

export function parse(s: string): Stitch {
  const m = /^(\w+?)(?:([*/])(\d+))?$/.exec(s)
  const t = (m?.[1] ?? 'ch') as BaseId
  return {
    t: t in BASE ? t : 'ch',
    n: m?.[2] === '*' ? Number(m[3]) : 1,
    tog: m?.[2] === '/' ? Number(m[3]) : 1,
  }
}

export const encode = (o: Stitch) => o.t + (o.n > 1 ? `*${o.n}` : o.tog > 1 ? `/${o.tog}` : '')

export function describe(s: string) {
  const o = parse(s)
  const b = BASE[o.t]
  if (o.n > 1) return { ...o, name: `${b.name}${o.n}目編み入れ`, height: b.height, heightNote: `目数：＋${o.n - 1}`,
    how: `前の段の同じ1目に、${b.name}を${o.n}回編みます。${o.n - 1}目増えます。` }
  if (o.tog > 1) return { ...o, name: `${b.name}${o.tog}目一度`, height: b.height, heightNote: `目数：−${o.tog - 1}`,
    how: `前の段の${o.tog}目それぞれに${b.name}を${b.lastStep}まで編み、最後に糸をかけて針にかかったループを全部一度に引き抜きます。${o.tog - 1}目減ります。` }
  return { ...o, name: b.name, height: b.height, heightNote: b.heightNote, how: b.how }
}

/** 段の最初に続く鎖（立ち上がり）の数 */
export function leadChains(row: string[]) {
  let k = 0
  while (row[k] === 'ch') k++
  return k
}

/** その目で増える目数 */
const produces = (s: string) => { const o = parse(s); return o.t === 'sl' ? 0 : o.tog > 1 ? 1 : o.n }
/** その目が前の段の目をいくつ使うか */
const consumes = (s: string) => { const o = parse(s); return o.t === 'sl' || o.t === 'ch' ? 0 : o.tog }

/** 立ち上がりの鎖は2目以上なら1目と数える（中長編み・長編み・長々編みの段） */
const leadCount = (row: string[]) => (leadChains(row) >= 2 ? 1 : 0)

export function stitchCount(row: string[]) {
  const L = leadChains(row)
  return row.slice(L).reduce((a, s) => a + produces(s), leadCount(row))
}

export function usedCount(row: string[]) {
  const L = leadChains(row)
  return row.slice(L).reduce((a, s) => a + consumes(s), leadCount(row))
}

// ログインと、作品・プロフィールのサーバー保存（Firebase）。
// 作品は users/{uid}/projects/{作品ID}、プロフィールは users/{uid} に入れる。
import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type Auth, type User,
} from 'firebase/auth'
import { collection, deleteDoc, doc, getFirestore, onSnapshot, setDoc, writeBatch, type Firestore } from 'firebase/firestore'
import { firebaseConfig, firebaseReady } from './firebase-config'
import type { Project } from './model/project'

export interface Profile {
  name: string
  /** アイコンの写真（小さく縮めた JPEG の data URL）。なければ null */
  photo: string | null
}

export interface Account {
  uid: string
  email: string | null
  profile: Profile
}

let app: FirebaseApp | null = null, auth: Auth | null = null, db: Firestore | null = null
function fb() {
  if (!firebaseReady) throw new Error('ログインの準備ができていません。')
  if (!app) { app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app) }
  return { auth: auth!, db: db! }
}

// ---------- ログイン ----------

/** ログイン状態が変わるたびに呼ばれる（ログアウト中は null） */
export function watchUser(fn: (u: User | null) => void) {
  if (!firebaseReady) { fn(null); return () => {} }
  return onAuthStateChanged(fb().auth, fn)
}

export const loginWithGoogle = () => signInWithPopup(fb().auth, new GoogleAuthProvider())
export const loginWithEmail = (email: string, pass: string) => signInWithEmailAndPassword(fb().auth, email, pass)
export async function signUpWithEmail(email: string, pass: string, name: string) {
  const cred = await createUserWithEmailAndPassword(fb().auth, email, pass)
  if (name) await updateProfile(cred.user, { displayName: name })
  await saveProfile(cred.user.uid, { name, photo: null })
  return cred
}
export const resetPassword = (email: string) => sendPasswordResetEmail(fb().auth, email)
export const logout = () => signOut(fb().auth)

/** Firebase のエラーを、やさしい日本語にする */
export function authMessage(e: unknown) {
  const code = (e as { code?: string })?.code ?? ''
  const map: Record<string, string> = {
    'auth/invalid-email': 'メールアドレスの形が正しくないようです。',
    'auth/missing-email': 'メールアドレスを入れてください。',
    'auth/missing-password': 'パスワードを入れてください。',
    'auth/invalid-credential': 'メールアドレスかパスワードがちがうようです。',
    'auth/wrong-password': 'メールアドレスかパスワードがちがうようです。',
    'auth/user-not-found': 'このメールアドレスの会員が見つかりません。',
    'auth/email-already-in-use': 'このメールアドレスは、もう登録されています。ログインしてください。',
    'auth/weak-password': 'パスワードは6文字以上にしてください。',
    'auth/popup-closed-by-user': 'ログインの画面が閉じられました。もう一度ためしてください。',
    'auth/popup-blocked': 'ログインの画面がブロックされました。ブラウザのポップアップを許可してください。',
    'auth/network-request-failed': 'インターネットにつながっていないようです。',
    'auth/too-many-requests': '何度も失敗したので、しばらく待ってからためしてください。',
    'auth/unauthorized-domain': 'このアドレスからはログインできない設定になっています（Firebase の「承認済みドメイン」に追加が必要です）。',
    'auth/operation-not-allowed': 'このログイン方法は、まだ有効になっていません（Firebase の設定が必要です）。',
  }
  return map[code] ?? 'うまくいきませんでした。少し待ってからもう一度ためしてください。'
}

// ---------- プロフィール ----------

export function watchProfile(uid: string, fallback: Profile, fn: (p: Profile) => void) {
  return onSnapshot(doc(fb().db, 'users', uid), snap => {
    const d = snap.data() as Partial<Profile> | undefined
    fn({ name: d?.name ?? fallback.name, photo: d?.photo === undefined ? fallback.photo : d.photo })
  }, () => fn(fallback))
}

export const saveProfile = (uid: string, p: Profile) => setDoc(doc(fb().db, 'users', uid), p, { merge: true })

// ---------- 作品 ----------
// Firestore は「配列の中の配列」を入れられないので、作品は JSON の文字にして1つの項目に入れる。

export function watchProjects(uid: string, fn: (list: Project[]) => void, onError: () => void) {
  return onSnapshot(collection(fb().db, 'users', uid, 'projects'), snap => {
    const list: Project[] = []
    snap.forEach(d => { try { list.push(JSON.parse((d.data() as { data: string }).data) as Project) } catch { /* こわれた作品はとばす */ } })
    fn(list)
  }, onError)
}

export const saveProject = (uid: string, p: Project) =>
  setDoc(doc(fb().db, 'users', uid, 'projects', p.id), { data: JSON.stringify(p), updatedAt: p.updatedAt })

export const deleteProject = (uid: string, id: string) => deleteDoc(doc(fb().db, 'users', uid, 'projects', id))

/** この端末の作品を、まとめてアカウントに入れる */
export async function uploadProjects(uid: string, list: Project[]) {
  const { db } = fb()
  for (let k = 0; k < list.length; k += 400) {
    const batch = writeBatch(db)
    for (const p of list.slice(k, k + 400)) batch.set(doc(db, 'users', uid, 'projects', p.id), { data: JSON.stringify(p), updatedAt: p.updatedAt })
    await batch.commit()
  }
}

/** アイコン用に、写真を正方形に切りぬいて小さくする（Firestore に入る大きさ） */
export async function avatarFrom(file: File, size = 256): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const c = document.createElement('canvas')
    c.width = c.height = size
    c.getContext('2d')!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size)
    return c.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Firebase の設定。
// Firebase コンソール → プロジェクトの設定 → マイアプリ（ウェブ）に出てくる値を貼りつけてください。
// この値は秘密のものではありません（守りは Firestore のルールで行います）。
export const firebaseConfig = {
  apiKey: 'AIzaSyD3wlVh4D5zjVFRtfN0W7H8JAXgXJlHTfk',
  authDomain: 'knitting-hitome.firebaseapp.com',
  projectId: 'knitting-hitome',
  appId: '1:600835207249:web:e12de3d2130d0f61a1c870',
}

/** 設定が入っているか（空のままなら、ログインなしでこの端末だけで動く） */
export const firebaseReady = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)

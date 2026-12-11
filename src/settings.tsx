import { createContext, useContext } from 'react'

/** アプリ全体の設定（このブラウザの中だけに保存） */
export interface Settings {
  /** 左利きモード：編み図を左右反転して表示する */
  leftHanded: boolean
}

export const DEFAULT_SETTINGS: Settings = { leftHanded: false }

const KEY = 'hitome.settings.v1'

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { leftHanded: Boolean((JSON.parse(raw) as Partial<Settings>).leftHanded) }
  } catch { /* 読めないときは初期値 */ }
  return DEFAULT_SETTINGS
}

export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* noop */ }
}

export const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS)
export const useSettings = () => useContext(SettingsContext)

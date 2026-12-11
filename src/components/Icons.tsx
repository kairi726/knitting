// サイドバー用アイコン（細い線・丸い端）
const PATHS = {
  home: <><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z" /><path d="M10 20.5V16a2 2 0 0 1 4 0v4.5" /></>,
  draw: <><path d="M15.6 4.4a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8L8.5 19.5 4 20l.5-4.5Z" /><path d="M14 6l4 4" /><path d="M4.6 15.4l4 4" /></>,
  knit: <><circle cx="15.5" cy="15" r="5" /><path d="M10.7 13.9c2.9-.1 6 1.6 7.4 4.9" /><path d="M12.6 10.8c2.9.4 5.6 2.5 6.6 5.5" /><path d="M4.8 20.5 9.6 6.3" /><path d="M9.6 6.3c.5-1.4 2.3-1.3 2.4 0" /></>,
  list: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /><circle cx="7.5" cy="7.5" r="1.4" /></>,
  dict: <><path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2Z" /><path d="M12 6.5v13" /><path d="M14.8 9.6l2.4 2.4M17.2 9.6l-2.4 2.4" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  chevron: <path d="M7 10l5 5 5-5" />,
  back: <path d="M15 5l-7 7 7 7" />,
  user: <><circle cx="12" cy="9" r="3.6" /><path d="M5.5 19.5c1.2-3.3 3.6-5 6.5-5s5.3 1.7 6.5 5" /></>,
  counter: <><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M9 10v4M7 12h4M14 12h3" /></>,
  trash: <><path d="M5 7h14" /><path d="M10 7V5h4v2" /><path d="M6.5 7l1 12.5h9L17.5 7" /><path d="M10.5 11v5M13.5 11v5" /></>,
  camera: <><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" /><circle cx="12" cy="12.5" r="3.5" /></>,
  pen: <><path d="M4 20c3-1 4.5-2.5 6-5s3-5 6.5-7.5" /><path d="M15 6.5l2.5 2.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  yarn: <><circle cx="12" cy="12" r="8" /><path d="M5.5 9.5c4 .2 9 2.6 12.5 7" /><path d="M8.5 5c-.6 4.4.6 10 4.6 14.6" /></>,
}

export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}

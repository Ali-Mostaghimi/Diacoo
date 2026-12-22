import type { ReactNode } from 'react'

const paths = {
  home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10" /><path d="M9.5 20v-6h5v6" /></>,
  glucose: <><path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11Z" /><path d="M9.5 15.5c.7 1 1.5 1.5 2.5 1.5" /></>,
  meal: <><path d="M4 3v7a3 3 0 0 0 3 3V3" /><path d="M7 13v8" /><path d="M16 3v18" /><path d="M16 3c3 1.5 4 4 4 7h-4" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  insulin: <><path d="m15 4 5 5" /><path d="m13 6 5 5" /><path d="M4 20 17 7" /><path d="m3 17 4 4" /><path d="M8 12 4 8" /><path d="m6 6 2 2" /></>,
  activity: <><circle cx="13" cy="4" r="2" /><path d="m7 21 3-7-3-3" /><path d="m10 14 4 3 2 4" /><path d="m9 8 4 3 4-2" /></>,
  stress: <><path d="M12 21a9 9 0 1 0-9-9" /><path d="M3 12h4l2-4 3 8 2-4h7" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  moon: <path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  camera: <><path d="M4 7h4l1.5-2h5L16 7h4v12H4Z" /><circle cx="12" cy="13" r="3" /></>,
  image: <><path d="M4 5h16v14H4Z" /><circle cx="9" cy="10" r="1.6" /><path d="m5 18 5-5 3 3 3-3 4 4" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  back: <path d="m10 6 6 6-6 6" />,
  forward: <path d="m14 6-6 6 6 6" />,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  minus: <path d="M5 12h14" />,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
  trash: <><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>,
  chart: <><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z" /></>,
  logout: <><path d="M15 4h4v16h-4" /><path d="M10 8 6 12l4 4" /><path d="M6 12h10" /></>,
  close: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
  alert: <><path d="M12 3 2 20h20Z" /><path d="M12 10v4" /><path d="M12 17h.01" /></>,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof paths

type IconProps = { name: IconName; size?: number; className?: string }

export function Icon({ name, size = 22, className = '' }: IconProps) {
  // Back and forward arrows are drawn for right-to-left and mirrored in left-to-right.
  const directional = name === 'back' || name === 'forward' ? ' directional' : ''
  return (
    <svg
      aria-hidden="true"
      className={`${className}${directional}`}
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      {paths[name]}
    </svg>
  )
}

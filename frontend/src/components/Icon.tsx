import type { ReactNode } from 'react'

const paths = {
  home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10" /><path d="M9.5 20v-6h5v6" /></>,
  glucose: <><path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11Z" /><path d="M9.5 15.5c.7 1 1.5 1.5 2.5 1.5" /></>,
  meal: <><path d="M4 3v7a3 3 0 0 0 3 3V3" /><path d="M7 13v8" /><path d="M16 3v18" /><path d="M16 3c3 1.5 4 4 4 7h-4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.5V3h4v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1v4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  insulin: <><path d="m15 4 5 5" /><path d="m13 6 5 5" /><path d="M4 20 17 7" /><path d="m3 17 4 4" /><path d="M8 12 4 8" /><path d="m6 6 2 2" /></>,
  activity: <><circle cx="13" cy="4" r="2" /><path d="m7 21 3-7-3-3" /><path d="m10 14 4 3 2 4" /><path d="m9 8 4 3 4-2" /></>,
  stress: <><path d="M12 21a9 9 0 1 0-9-9" /><path d="M3 12h4l2-4 3 8 2-4h7" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  moon: <path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z" />,
  camera: <><path d="M4 7h4l1.5-2h5L16 7h4v12H4Z" /><circle cx="12" cy="13" r="3" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  chevronRight: <path d="m14 18-6-6 6-6" />,
  chevronLeft: <path d="m10 18 6-6-6-6" />,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  minus: <path d="M5 12h14" />,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof paths

type IconProps = { name: IconName; size?: number; className?: string }

export function Icon({ name, size = 22, className = '' }: IconProps) {
  const isDirectionalChevron = name === 'chevronLeft' || name === 'chevronRight'

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      <g transform={isDirectionalChevron ? 'rotate(180 12 12)' : undefined}>
        {paths[name]}
      </g>
    </svg>
  )
}

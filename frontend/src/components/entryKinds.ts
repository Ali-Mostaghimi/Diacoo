import type { EntryKind } from '../types'
import type { IconName } from './Icon'

export const entryKinds: Array<{ kind: EntryKind; to: string; icon: IconName; tone: string }> = [
  { kind: 'glucose', to: '/log/glucose', icon: 'glucose', tone: 'green' },
  { kind: 'meal', to: '/log/meal', icon: 'meal', tone: 'orange' },
  { kind: 'insulin', to: '/log/insulin', icon: 'insulin', tone: 'blue' },
  { kind: 'activity', to: '/log/activity', icon: 'activity', tone: 'violet' },
  { kind: 'stress', to: '/log/stress', icon: 'stress', tone: 'rose' },
]

export const toneOf = Object.fromEntries(entryKinds.map((item) => [item.kind, item])) as Record<
  EntryKind,
  (typeof entryKinds)[number]
>

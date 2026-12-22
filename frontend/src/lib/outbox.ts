import { create } from 'zustand'
import { useAppStore } from '../store/useAppStore'
import type { EntryKind } from '../types'
import { apiClient } from './api'
import { accountApi, endpoints } from './trackingApi'

/**
 * Entries waiting on the phone. Inside the Android app a new entry is first
 * stored in a local database and then sent by a background worker, which keeps
 * trying until the server has it. In a browser entries go straight to the API.
 */
export type OutboxEntry = {
  clientId: string
  kind: EntryKind
  date: string
  time: string
  /** The server refused the entry, so it is not tried again by itself. */
  rejected: boolean
  error: string | null
}

export const useOutbox = create<{ entries: OutboxEntry[] }>(() => ({ entries: [] }))

/** Fired on window when a waiting entry has reached the server. */
export const ENTRY_SENT_EVENT = 'diacoo:entry-sent'

const TOKEN_RETRY_MS = 60_000
let lastTokenRequest = 0

/** The app's native outbox. Missing in browsers and in older app versions. */
function nativeOutbox() {
  const native = window.DiacooNative
  // The app sends to its own site, so the API has to be on the same origin.
  if (!native?.enqueueEntry || !native.outboxState || !apiClient.defaults.baseURL?.startsWith('/')) return undefined
  return native as Required<DiacooNativeBridge>
}

const currentUserId = () => useAppStore.getState().user?.id

/** Who and where the Android app sends an entry of this kind. Undefined without an outbox. */
export function outboxTarget(kind: EntryKind) {
  const userId = currentUserId()
  if (!nativeOutbox() || !userId) return undefined
  return { userId, path: `${apiClient.defaults.baseURL}${endpoints[kind]}` }
}

export function newClientId() {
  // crypto.randomUUID only exists on HTTPS pages.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** Reads the waiting entries again and makes sure the app is able to send them. */
export function refreshOutbox() {
  const native = nativeOutbox()
  const userId = currentUserId()
  if (!native || !userId) return useOutbox.setState({ entries: [] })
  const state: { entries: OutboxEntry[]; hasToken: boolean } = JSON.parse(native.outboxState(String(userId)))
  useOutbox.setState({ entries: state.entries })
  if (!state.hasToken) void renewUploadToken()
}

/** Gives the app a fresh token for background uploads. The old one stays in use if this fails. */
export async function renewUploadToken() {
  const native = nativeOutbox()
  const userId = currentUserId()
  if (!native || !userId || Date.now() - lastTokenRequest < TOKEN_RETRY_MS) return
  lastTokenRequest = Date.now()
  try {
    const token = await accountApi.uploadToken()
    if (currentUserId() === userId) native.setUploadToken(String(userId), token)
  } catch {
    lastTokenRequest = 0
  }
}

function toBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** Stores a new entry on the phone. False when there is no outbox, or it could not store it. */
export async function saveToOutbox(kind: EntryKind, clientId: string, data: Record<string, unknown>) {
  const native = nativeOutbox()
  const target = outboxTarget(kind)
  if (!native || !target) return false
  try {
    const fields = Object.fromEntries(Object.entries(data).filter(([, value]) => !(value instanceof File)))
    const photo = Object.values(data).find((value) => value instanceof File)
    const result = native.enqueueEntry(JSON.stringify({
      clientId,
      ...target,
      kind,
      fields,
      photo: photo ? await toBase64(photo) : null,
      photoType: photo?.type || null,
      language: useAppStore.getState().language,
    }))
    if (result !== 'ok') return false
    refreshOutbox()
    return true
  } catch {
    return false
  }
}

export function retryOutbox() {
  nativeOutbox()?.retryUploads(String(currentUserId()))
  refreshOutbox()
}

export function discardFromOutbox(clientId: string) {
  nativeOutbox()?.discardEntry(String(currentUserId()), clientId)
  refreshOutbox()
}

/** On sign-out. Waiting entries stay on the phone until the same user signs in again. */
export function closeOutbox() {
  nativeOutbox()?.clearUploadTokens()
  lastTokenRequest = 0
  useOutbox.setState({ entries: [] })
}

/** Follows the background worker. `onSent` runs when nothing is waiting any more. */
export function watchOutbox(onSent: () => void) {
  const listener = (event: Event) => {
    const { event: name, payload } = (event as CustomEvent<{ event: string; payload: { change?: string } }>).detail
    if (name !== 'outboxChanged') return
    refreshOutbox()
    if (payload.change !== 'sent') return
    window.dispatchEvent(new Event(ENTRY_SENT_EVENT))
    if (useOutbox.getState().entries.length === 0) onSent()
  }
  window.addEventListener('diacoo-native', listener)
  return () => window.removeEventListener('diacoo-native', listener)
}

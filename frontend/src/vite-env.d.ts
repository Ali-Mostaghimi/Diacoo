/// <reference types="vite/client" />

interface DiacooNativeBridge {
  scheduleAlarm(payload: string): string
  cancelAlarm(id: string): string
  rescheduleAlarm?(payload: string): string
  showNotification(payload: string): string
  requestExactAlarmPermission(): string
  // The outbox. Missing in app versions before it was added.
  enqueueEntry?(payload: string): string
  outboxState?(userId: string): string
  setUploadToken?(userId: string, token: string): void
  clearUploadTokens?(): void
  retryUploads?(userId: string): void
  discardEntry?(userId: string, clientId: string): void
}

interface Window {
  DiacooNative?: DiacooNativeBridge
}

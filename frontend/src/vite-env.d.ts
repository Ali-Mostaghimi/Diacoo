/// <reference types="vite/client" />

interface DiacooNativeBridge {
  scheduleAlarm(payload: string): string
  cancelAlarm(id: string): string
  rescheduleAlarm?(payload: string): string
  showNotification(payload: string): string
  requestExactAlarmPermission(): string
}

interface Window {
  DiacooNative?: DiacooNativeBridge
}

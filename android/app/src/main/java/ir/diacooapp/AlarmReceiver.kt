package ir.diacooapp

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val rawJson = AlarmScheduler.extractAlarmJson(intent) ?: return
        val payload = AlarmPayload.fromJsonString(rawJson).firstOrNull() ?: return

        NotificationHelper.ensureChannels(context)
        NotificationHelper.showNotification(context, payload)
        if (payload.repeatDaily) {
            val next = payload.nextDay()
            AlarmStorage.save(context, next)
            AlarmScheduler.schedule(context, next)
        } else {
            AlarmStorage.remove(context, payload.id)
        }
        NativeEventBridge.dispatch("alarmFired", payload.toJson().toString())
    }
}

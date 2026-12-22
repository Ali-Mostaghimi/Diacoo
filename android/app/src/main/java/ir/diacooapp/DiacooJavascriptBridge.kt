package ir.diacooapp

import android.util.Log
import android.webkit.JavascriptInterface

class DiacooJavascriptBridge(
    private val activity: MainActivity
) {
    @JavascriptInterface
    fun scheduleAlarm(rawJson: String) {
        AlarmPayload.fromJsonString(rawJson).forEach { payload ->
            AlarmStorage.save(activity, payload)
            AlarmScheduler.schedule(activity, payload)
        }
    }

    @JavascriptInterface
    fun cancelAlarm(alarmId: String) {
        AlarmStorage.remove(activity, alarmId)
        AlarmScheduler.cancel(activity, alarmId)
        // On sign-out a reminder still on screen must not log for the old account.
        NotificationHelper.cancel(activity, alarmId)
    }

    @JavascriptInterface
    fun rescheduleAlarm(rawJson: String) {
        AlarmPayload.fromJsonString(rawJson).forEach { payload ->
            AlarmStorage.save(activity, payload)
            AlarmScheduler.cancel(activity, payload.id)
            AlarmScheduler.schedule(activity, payload)
        }
    }

    @JavascriptInterface
    fun showNotification(rawJson: String) {
        AlarmPayload.fromJsonString(rawJson).forEach { payload ->
            NotificationHelper.showNotification(activity, payload)
        }
    }

    /** Saves a new entry on the phone and starts sending it. Returns "ok" once it is stored. */
    @JavascriptInterface
    fun enqueueEntry(rawJson: String): String {
        return try {
            Outbox.get(activity).add(rawJson)
            UploadWorker.start(activity)
            "ok"
        } catch (error: Exception) {
            Log.w("Diacoo", "Could not store the entry", error)
            "error"
        }
    }

    /** The user's entries that are not on the server yet, and whether they can be sent. */
    @JavascriptInterface
    fun outboxState(userId: String): String = Outbox.get(activity).stateJson(userId.toLong()).toString()

    @JavascriptInterface
    fun setUploadToken(userId: String, token: String) {
        Outbox.get(activity).setToken(userId.toLong(), token)
        UploadWorker.startIfNeeded(activity)
    }

    /** On sign-out. Unsent entries wait until the same user signs in again. */
    @JavascriptInterface
    fun clearUploadTokens() {
        Outbox.get(activity).clearTokens()
    }

    @JavascriptInterface
    fun retryUploads(userId: String) {
        Outbox.get(activity).retryRejected(userId.toLong())
        UploadWorker.start(activity)
    }

    @JavascriptInterface
    fun discardEntry(userId: String, clientId: String) {
        Outbox.get(activity).discardRejected(userId.toLong(), clientId)
    }

    @JavascriptInterface
    fun requestExactAlarmPermission() {
        activity.runOnUiThread {
            activity.requestExactAlarmPermissionFromBridge()
        }
    }

    @JavascriptInterface
    fun requestNotificationPermission() {
        activity.runOnUiThread {
            activity.requestNotificationPermissionFromBridge()
        }
    }
}

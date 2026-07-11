package com.example.diacoo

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

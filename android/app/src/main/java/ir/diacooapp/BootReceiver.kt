package ir.diacooapp

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (
            intent.action == Intent.ACTION_BOOT_COMPLETED ||
            intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
        ) {
            AppUpdate.cleanUp(context)
            AlarmStorage.all(context)
                .map { alarm -> if (alarm.repeatDaily) alarm.nextDay() else alarm }
                .filter { alarm -> alarm.triggerEpochMs > System.currentTimeMillis() }
                .forEach { alarm -> AlarmScheduler.schedule(context, alarm) }
        }
    }
}

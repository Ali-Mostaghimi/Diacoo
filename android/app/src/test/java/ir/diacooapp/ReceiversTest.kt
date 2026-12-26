package ir.diacooapp

import android.Manifest
import android.app.AlarmManager
import android.app.Application
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ReceiversTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val notifications = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    private val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    private val reminder = AlarmPayload("glucose_after_lunch", 1_900_000_000_000, "glucose", "Diacoo", "Glucose after lunch", tag = "after_lunch")

    @Before
    fun grantNotifications() {
        shadowOf(context as Application).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
    }

    private fun firedIntent(payload: AlarmPayload): Intent {
        AlarmScheduler.schedule(context, payload)
        val operation = shadowOf(alarms).scheduledAlarms.single().operation
        return shadowOf(operation).savedIntent
    }

    @Test
    fun `a fired alarm shows a notification that opens the right form`() {
        AlarmStorage.save(context, reminder)
        AlarmReceiver().onReceive(context, firedIntent(reminder))

        val shown = shadowOf(notifications).allNotifications.single()
        assertEquals("Diacoo", shadowOf(shown).contentTitle)
        assertEquals("Glucose after lunch", shadowOf(shown).contentText)
        assertEquals("glucose_v2", shown.channelId)

        val opens = shadowOf(shown.contentIntent).savedIntent
        assertEquals(MainActivity::class.java.name, opens.component?.className)
        assertEquals("#/log/glucose?tag=after_lunch", opens.getStringExtra(Constants.EXTRA_ROUTE))

        // A fired one-shot alarm is no longer pending.
        assertTrue(AlarmStorage.all(context).isEmpty())
    }

    @Test
    fun `logging in the app takes the notification away and leaves the reminder for tomorrow`() {
        val activity = org.robolectric.Robolectric.buildActivity(MainActivity::class.java).get()
        val daily = reminder.copy(repeatDaily = true)
        NotificationHelper.showNotification(context, daily)
        val bridge = DiacooJavascriptBridge(activity)

        // What the web app sends after an entry is saved. See clearAnsweredReminders.
        bridge.cancelAlarm(daily.id)
        bridge.scheduleAlarm("[${daily.toJson()}]")

        assertTrue(shadowOf(notifications).allNotifications.isEmpty())
        assertEquals(daily.triggerEpochMs, shadowOf(alarms).scheduledAlarms.single().triggerAtTime)
        assertEquals(daily.id, AlarmStorage.all(context).single().id)
    }

    @Test
    fun `an unrelated broadcast shows nothing`() {
        AlarmReceiver().onReceive(context, Intent("something.else"))
        assertTrue(shadowOf(notifications).allNotifications.isEmpty())
    }

    @Test
    fun `after a reboot only reminders still ahead are scheduled again`() {
        val now = System.currentTimeMillis()
        AlarmStorage.save(context, reminder.copy(id = "past", triggerEpochMs = now - 60_000))
        AlarmStorage.save(context, reminder.copy(id = "future", triggerEpochMs = now + 3_600_000))

        BootReceiver().onReceive(context, Intent(Intent.ACTION_BOOT_COMPLETED))

        val scheduled = shadowOf(alarms).scheduledAlarms.single()
        assertEquals(now + 3_600_000, scheduled.triggerAtTime)
    }

    @Test
    fun `other system broadcasts do not reschedule`() {
        AlarmStorage.save(context, reminder.copy(triggerEpochMs = System.currentTimeMillis() + 3_600_000))
        BootReceiver().onReceive(context, Intent(Intent.ACTION_TIME_CHANGED))
        assertTrue(shadowOf(alarms).scheduledAlarms.isEmpty())
    }

    @Test
    fun `creates a notification channel for every reminder type and for updates`() {
        NotificationHelper.ensureChannels(context)
        assertEquals(
            setOf("glucose_v2", "insulin_v2", "meal_v2", "stress_v2", "activity_v2", "general_v2", "updates"),
            notifications.notificationChannels.map { it.id }.toSet()
        )
    }

    @Test
    fun `reminders play the Diacoo sound, also after an update from the default sound`() {
        notifications.createNotificationChannel(
            android.app.NotificationChannel("glucose", "Glucose reminders", NotificationManager.IMPORTANCE_HIGH)
        )
        NotificationHelper.ensureChannels(context)
        assertEquals(null, notifications.getNotificationChannel("glucose"))
        val sound = notifications.getNotificationChannel("glucose_v2").sound
        assertEquals("android.resource://ir.diacooapp/raw/diacoo_reminder", sound.toString())
        assertTrue(context.resources.getIdentifier("diacoo_reminder", "raw", context.packageName) != 0)
    }
}

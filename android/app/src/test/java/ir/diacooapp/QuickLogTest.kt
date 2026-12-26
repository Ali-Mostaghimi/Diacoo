package ir.diacooapp

import android.Manifest
import android.app.AlarmManager
import android.app.Application
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.RemoteInput
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.test.core.app.ApplicationProvider
import androidx.work.testing.WorkManagerTestInitHelper
import java.math.BigDecimal
import java.util.Calendar
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class QuickLogTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val notifications = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    private val outbox get() = Outbox.get(context)

    @Before
    fun setUp() {
        Outbox.reset()
        WorkManagerTestInitHelper.initializeTestWorkManager(context)
        shadowOf(context as Application).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        NotificationHelper.ensureChannels(context)
    }

    @After
    fun tearDown() = Outbox.reset()

    private fun reminder(type: String, path: String, fields: String, steps: String) = AlarmPayload(
        id = "r", triggerEpochMs = 1, type = type, title = "Diacoo", body = "Time to log",
        quickLog = JSONObject(
            """{"userId":1,"path":"/api/tracking/$path/","language":"en","fields":$fields,"steps":$steps,
                "texts":{"saved":"Logged","sending":"Sending","undo":"Undo","tooLate":"Too late","failed":"Failed"}}"""
        )
    )

    private val glucoseStep =
        """{"name":"value","input":"number","prompt":"Reading","action":"Log","min":20,"max":600,"decimals":0,"invalid":"20 to 600","format":"{value} mg/dL"}"""
    private val fasting = reminder(
        "glucose", "glucose-readings", """{"tag":"fasting"}""",
        """[$glucoseStep,{"name":"sleep_quality","input":"choice","prompt":"Sleep?","format":"Sleep {value}",
            "options":[{"value":1,"label":"1"},{"value":2,"label":"2"},{"value":3,"label":"3"}]}]"""
    )
    private val lantus = reminder(
        "insulin", "insulin-doses", """{"type":"lantus"}""",
        """[{"name":"amount","input":"number","prompt":"Dose","action":"Other","min":0.5,"max":100,"decimals":1,"invalid":"no",
            "format":"{value} units","suggestion":{"label":"I took 18 units","value":18}}]"""
    )

    private val shown: Notification get() = shadowOf(notifications).allNotifications.single()
    private val text get() = shown.extras.getCharSequence(Notification.EXTRA_TEXT).toString()
    private val title get() = shown.extras.getCharSequence(Notification.EXTRA_TITLE).toString()

    private fun tap(intent: PendingIntent, typed: String? = null) {
        val sent = Intent(shadowOf(intent).savedIntent)
        if (typed != null) {
            val input = RemoteInput.Builder(QuickLog.KEY_TEXT).build()
            RemoteInput.addResultsToIntent(arrayOf(input), sent, Bundle().apply { putCharSequence(QuickLog.KEY_TEXT, typed) })
        }
        QuickLogReceiver().onReceive(context, sent)
    }

    @Suppress("DEPRECATION")
    private fun choices(): View = shown.bigContentView.apply(context, FrameLayout(context))

    @Test
    fun `a fasting reading is typed in, then sleep is chosen, and both are saved together`() {
        NotificationHelper.showNotification(context, fasting)
        assertEquals("Time to log", text)
        tap(shown.actions.single().actionIntent, "۱۴۵")
        assertEquals("145 mg/dL · Sleep?", text)
        assertTrue(outbox.entries().isEmpty())

        val view = choices()
        assertEquals("2", view.findViewById<TextView>(R.id.choice_2).text.toString())
        assertEquals(View.GONE, view.findViewById<View>(R.id.choice_4).visibility)
        view.findViewById<View>(R.id.choice_2).performClick()
        shadowOf(android.os.Looper.getMainLooper()).idle()
        val broadcast = shadowOf(context as Application).broadcastIntents.last()
        QuickLogReceiver().onReceive(context, broadcast)

        val entry = outbox.entries().single()
        assertEquals(145, entry.fields.getInt("value"))
        assertEquals(2, entry.fields.getInt("sleep_quality"))
        assertEquals("fasting", entry.fields.getString("tag"))
        assertTrue(entry.fields.getString("date").matches(Regex("\\d{4}-\\d\\d-\\d\\d")))
        assertEquals("✓ Logged: 145 mg/dL · Sleep 2", title)
    }

    @Test
    fun `a value out of range is explained and can be typed again`() {
        NotificationHelper.showNotification(context, fasting)
        for (wrong in listOf("5", "abc", "", "120.5", "9999")) {
            tap(shown.actions.single().actionIntent, wrong)
            assertEquals(wrong, "20 to 600", text)
        }
        tap(shown.actions.single().actionIntent, "120")
        assertEquals("120 mg/dL · Sleep?", text)
    }

    @Test
    fun `the usual dose takes one tap, a double tap counts once, and undo asks again`() {
        NotificationHelper.showNotification(context, lantus)
        assertEquals(listOf("I took 18 units", "Other"), shown.actions.map { it.title.toString() })
        val usual = shown.actions[0].actionIntent
        val sent = Intent(shadowOf(usual).savedIntent)
        QuickLogReceiver().onReceive(context, sent)
        QuickLogReceiver().onReceive(context, sent)
        assertEquals(18.0, outbox.entries().single().fields.getDouble("amount"), 0.0)

        tap(shown.actions.single().actionIntent)
        assertTrue(outbox.entries().isEmpty())
        tap(shown.actions[1].actionIntent, "17٫5")
        assertEquals(17.5, outbox.entries().single().fields.getDouble("amount"), 0.0)
    }

    @Test
    fun `an activity is saved with the time it started`() {
        val activity = reminder(
            "activity", "activities", "{}",
            """[{"name":"duration_minutes","input":"choice","prompt":"Minutes?","options":[{"value":90,"label":"90"}]}]"""
        )
        activity.quickLog!!.put("minutesBefore", "duration_minutes")
        val before = System.currentTimeMillis()
        QuickLog.start(activity).answer(context, "90")

        val fields = outbox.entries().single().fields
        val started = java.text.SimpleDateFormat("yyyy-MM-dd HH:mm", java.util.Locale.US)
            .parse("${fields.getString("date")} ${fields.getString("time")}")!!.time
        assertEquals(90.0, (before - started) / 60_000.0, 1.1)
    }

    @Test
    fun `a meal answered before it is due is saved with the due time, and later with the time of the answer`() {
        val minute = 60_000L
        val now = System.currentTimeMillis()
        fun savedAt(reminderAt: Long): Long {
            Outbox.reset()
            val meal = reminder(
                "meal", "meals", """{"meal":"lunch"}""",
                """[{"name":"carbs","input":"choice","prompt":"Carbs?","options":[{"value":3,"label":"3"}]}]"""
            ).copy(triggerEpochMs = reminderAt)
            meal.quickLog!!.put("dueAfterMinutes", 5)
            QuickLog.start(meal).answer(context, "3")
            val fields = outbox.entries().last().fields
            return java.text.SimpleDateFormat("yyyy-MM-dd HH:mm", java.util.Locale.US)
                .parse("${fields.getString("date")} ${fields.getString("time")}")!!.time
        }
        assertEquals(5.0, (savedAt(now) - now) / minute.toDouble(), 1.1)
        assertEquals(0.0, (savedAt(now - 60 * minute) - now) / minute.toDouble(), 1.1)
    }

    @Test
    fun `undo is refused once the entry is on its way`() {
        NotificationHelper.showNotification(context, lantus)
        tap(shown.actions[0].actionIntent)
        assertTrue(outbox.claim(outbox.entries().single()))
        tap(shown.actions.single().actionIntent)
        assertEquals("Too late", text)
        assertEquals(1, outbox.entries().size)
    }

    @Test
    fun `a withdrawn entry cannot be claimed for sending`() {
        NotificationHelper.showNotification(context, lantus)
        tap(shown.actions[0].actionIntent)
        val entry = outbox.entries().single()
        assertTrue(outbox.withdraw(entry.clientId))
        assertTrue(!outbox.claim(entry))
    }

    @Test
    fun `reads numbers however they are typed`() {
        assertEquals(BigDecimal("145"), QuickLog.parseNumber(" 145 "))
        assertEquals(BigDecimal("17.5"), QuickLog.parseNumber("۱۷٫۵"))
        assertEquals(BigDecimal("17.5"), QuickLog.parseNumber("١٧,5"))
        for (bad in listOf("", "-5", "12a", "1.2.3", "1e3")) assertNull(QuickLog.parseNumber(bad))
    }

    @Test
    fun `daily reminders come back tomorrow without opening the app`() {
        val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val at = System.currentTimeMillis() - 1_000
        val daily = lantus.copy(triggerEpochMs = at, repeatDaily = true)
        AlarmScheduler.schedule(context, daily)
        AlarmReceiver().onReceive(context, shadowOf(shadowOf(alarms).scheduledAlarms.single().operation).savedIntent)

        val tomorrow = Calendar.getInstance().apply { timeInMillis = at; add(Calendar.DAY_OF_YEAR, 1) }.timeInMillis
        val stored = AlarmStorage.all(context).single()
        assertEquals(tomorrow, stored.triggerEpochMs)
        assertEquals(daily.quickLog.toString(), stored.quickLog.toString())
        assertEquals(tomorrow, shadowOf(alarms).scheduledAlarms.single().triggerAtTime)
    }
}

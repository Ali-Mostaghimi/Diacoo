package ir.diacooapp

import android.app.AlarmManager
import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowAlarmManager

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AlarmSchedulerTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    private val payload = AlarmPayload("glucose_fasting", 1_900_000_000_000, "glucose", "Diacoo", "Fasting glucose", tag = "fasting")

    @Test
    fun `schedules a wake-up alarm at the reminder time carrying the reminder`() {
        ShadowAlarmManager.setCanScheduleExactAlarms(true)
        AlarmScheduler.schedule(context, payload)

        val scheduled = shadowOf(alarmManager).scheduledAlarms.single()
        assertEquals(AlarmManager.RTC_WAKEUP, scheduled.type)
        assertEquals(payload.triggerEpochMs, scheduled.triggerAtTime)

        val intent = shadowOf(scheduled.operation).savedIntent
        assertEquals(payload, AlarmPayload.fromJsonString(AlarmScheduler.extractAlarmJson(intent)!!).single())
    }

    @Test
    fun `still schedules the reminder when exact alarms are not allowed`() {
        ShadowAlarmManager.setCanScheduleExactAlarms(false)
        AlarmScheduler.schedule(context, payload)
        assertEquals(payload.triggerEpochMs, shadowOf(alarmManager).scheduledAlarms.single().triggerAtTime)
    }

    @Test
    fun `scheduling the same reminder again replaces it`() {
        AlarmScheduler.schedule(context, payload)
        AlarmScheduler.schedule(context, payload.copy(triggerEpochMs = payload.triggerEpochMs + 60_000))
        assertEquals(payload.triggerEpochMs + 60_000, shadowOf(alarmManager).scheduledAlarms.single().triggerAtTime)
    }

    @Test
    fun `cancels a reminder by id`() {
        AlarmScheduler.schedule(context, payload)
        AlarmScheduler.schedule(context, payload.copy(id = "lantus_daily", type = "insulin"))
        AlarmScheduler.cancel(context, "glucose_fasting")

        val left = shadowOf(alarmManager).scheduledAlarms.single()
        assertEquals("lantus_daily", AlarmPayload.fromJsonString(AlarmScheduler.extractAlarmJson(shadowOf(left.operation).savedIntent)!!).single().id)
    }

    @Test
    fun `an intent without a reminder yields nothing`() {
        assertNull(AlarmScheduler.extractAlarmJson(android.content.Intent()))
    }
}

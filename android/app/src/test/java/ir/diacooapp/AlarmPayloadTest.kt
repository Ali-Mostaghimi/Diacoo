package ir.diacooapp

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AlarmPayloadTest {
    @Test
    fun `parses the reminder list the web app sends`() {
        // Same shape as syncReminders() in frontend/src/lib/diacooNative.ts.
        val json = """
            [
              {"id":"glucose_fasting","type":"glucose","tag":"fasting","title":"Diacoo","body":"Time for: fasting glucose","triggerEpochMs":1781150400000},
              {"id":"lantus_daily","type":"insulin","title":"Diacoo","body":"Time for: Lantus","triggerEpochMs":1781200800000}
            ]
        """

        val alarms = AlarmPayload.fromJsonString(json)

        assertEquals(2, alarms.size)
        assertEquals(
            AlarmPayload("glucose_fasting", 1781150400000, "glucose", "Diacoo", "Time for: fasting glucose", tag = "fasting"),
            alarms[0]
        )
        assertNull(alarms[1].tag)
        assertEquals("#/log/insulin", alarms[1].resolvedRoute())
    }

    @Test
    fun `parses a single object and fills in defaults`() {
        val alarm = AlarmPayload.fromJsonString("""  {"id":"x","triggerEpochMs":5}  """).single()
        assertEquals(AlarmPayload("x", 5, "general", "Diacoo", ""), alarm)
    }

    @Test
    fun `treats JSON null and blank text as missing`() {
        val alarm = AlarmPayload.fromJsonString(
            """{"id":"x","triggerEpochMs":1,"type":"glucose","tag":null,"route":"  "}"""
        ).single()
        assertNull(alarm.tag)
        assertNull(alarm.route)
        assertEquals("#/log/glucose", alarm.resolvedRoute())
    }

    @Test
    fun `opens the matching form when tapped`() {
        fun route(type: String, tag: String? = null) = AlarmPayload("id", 0, type, "t", "b", tag = tag).resolvedRoute()

        assertEquals("#/log/glucose?tag=after_lunch", route("glucose", "after_lunch"))
        assertEquals("#/log/meal", route("meal"))
        assertEquals("#/log/insulin", route("insulin"))
        assertEquals("#/log/activity", route("activity"))
        assertEquals("#/log/stress", route("stress"))
        assertEquals("#/dashboard", route("general"))
        assertEquals("#/history", AlarmPayload("id", 0, "meal", "t", "b", route = "#/history").resolvedRoute())
    }

    @Test
    fun `survives a round trip through JSON`() {
        val alarm = AlarmPayload("a", 42, "glucose", "Diacoo", "Body", tag = "bedtime", route = "#/x", overrideScope = "today")
        assertEquals(alarm, AlarmPayload.fromJsonObject(alarm.toJson()))
    }
}

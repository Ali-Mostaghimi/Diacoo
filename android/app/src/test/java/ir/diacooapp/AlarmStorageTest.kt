package ir.diacooapp

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AlarmStorageTest {
    private val context: Context = ApplicationProvider.getApplicationContext()

    private fun alarm(id: String, at: Long = 1_000) = AlarmPayload(id, at, "glucose", "Diacoo", "Body")

    @Test
    fun `starts empty`() {
        assertTrue(AlarmStorage.all(context).isEmpty())
    }

    @Test
    fun `saving an alarm with the same id replaces it`() {
        AlarmStorage.save(context, alarm("a", 1_000))
        AlarmStorage.save(context, alarm("b"))
        AlarmStorage.save(context, alarm("a", 2_000))

        val alarms = AlarmStorage.all(context)
        assertEquals(listOf("b", "a"), alarms.map { it.id })
        assertEquals(2_000L, alarms.last().triggerEpochMs)
    }

    @Test
    fun `removes one alarm and keeps the others`() {
        AlarmStorage.save(context, alarm("a"))
        AlarmStorage.save(context, alarm("b"))
        AlarmStorage.remove(context, "a")
        assertEquals(listOf("b"), AlarmStorage.all(context).map { it.id })
    }
}

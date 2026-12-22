package ir.diacooapp

import android.content.Context
import android.util.Base64
import androidx.test.core.app.ApplicationProvider
import java.util.UUID
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.SocketPolicy
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class OutboxTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val server = MockWebServer()
    private lateinit var outbox: Outbox
    private lateinit var uploader: OutboxUploader

    @Before
    fun setUp() {
        Outbox.reset()
        outbox = Outbox.get(context)
        outbox.setToken(1, "upload-token")
        server.start()
        uploader = OutboxUploader(outbox, server.url("/").toString())
    }

    @After
    fun tearDown() {
        server.shutdown()
        Outbox.reset()
    }

    private fun dose(userId: Long = 1, id: String = UUID.randomUUID().toString()): String {
        outbox.add(
            """{"clientId":"$id","userId":$userId,"kind":"insulin","path":"/api/tracking/insulin-doses/",
                "fields":{"type":"lantus","amount":14,"date":"2026-12-22","time":"22:00"},"photo":null,"photoType":null,"language":"fa"}"""
        )
        return id
    }

    private fun reply(status: Int, body: String = """{"id":7}""") =
        server.enqueue(MockResponse().setResponseCode(status).setBody(body))

    @Test
    fun `sends an entry with its id and removes it once the server has it`() {
        val id = dose()
        reply(201)
        assertTrue(uploader.uploadAll())

        val request = server.takeRequest()
        assertEquals("/api/tracking/insulin-doses/", request.path)
        assertEquals("Bearer upload-token", request.getHeader("Authorization"))
        val body = JSONObject(request.body.readUtf8())
        assertEquals(id, body.getString("client_id"))
        assertEquals("2026-12-22", body.getString("date"))
        assertTrue(outbox.entries().isEmpty())
    }

    @Test
    fun `sends a meal photo unchanged and deletes the local copy`() {
        val photo = ByteArray(300) { it.toByte() }
        outbox.add(
            JSONObject().put("clientId", UUID.randomUUID().toString()).put("userId", 1).put("kind", "meal")
                .put("path", "/api/tracking/meals/").put("fields", JSONObject().put("meal", "lunch").put("carbs", 3))
                .put("photo", Base64.encodeToString(photo, Base64.NO_WRAP)).put("photoType", "image/jpeg").toString()
        )
        val file = outbox.entries().single().photo!!
        assertTrue(file.exists())
        reply(201)
        assertTrue(uploader.uploadAll())

        val request = server.takeRequest()
        assertTrue(request.getHeader("Content-Type")!!.startsWith("multipart/form-data; boundary="))
        val sent = String(request.body.readByteArray(), Charsets.ISO_8859_1)
        assertTrue(sent.contains("name=\"carbs\"\r\n\r\n3\r\n"))
        assertTrue(sent.contains("filename=\"meal.jpg\""))
        assertTrue(sent.contains(String(photo, Charsets.ISO_8859_1)))
        assertFalse(file.exists())
    }

    @Test
    fun `keeps the entry when the reply is lost, and sends the same id again`() {
        val id = dose()
        server.enqueue(MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST))
        server.enqueue(MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST))
        assertFalse(uploader.uploadAll())
        assertEquals(id, outbox.entries().single().clientId)
        while (server.requestCount > 0 && server.takeRequest(100, java.util.concurrent.TimeUnit.MILLISECONDS) != null) Unit

        server.dispatcher = object : okhttp3.mockwebserver.Dispatcher() {
            override fun dispatch(request: okhttp3.mockwebserver.RecordedRequest) = MockResponse().setBody("""{"id":7}""")
        }
        assertTrue(uploader.uploadAll())
        assertEquals(id, JSONObject(server.takeRequest().body.readUtf8()).getString("client_id"))
        assertTrue(outbox.entries().isEmpty())
    }

    @Test
    fun `a server error or a Wi-Fi login page is tried again later`() {
        dose()
        reply(503, "")
        assertFalse(uploader.uploadAll())
        reply(200, "<html>Log in to Wi-Fi</html>")
        assertFalse(uploader.uploadAll())
        assertEquals(1, outbox.sendable().size)
    }

    @Test
    fun `a refused entry is kept with its reason and does not hold up the next one`() {
        val refused = dose()
        dose()
        reply(400, """{"amount":["Too much."]}""")
        reply(201)
        assertTrue(uploader.uploadAll())

        val left = outbox.entries().single()
        assertEquals(refused, left.clientId)
        assertEquals("Too much.", left.error)
        assertTrue(outbox.sendable().isEmpty())

        outbox.retryRejected(1)
        assertEquals(1, outbox.sendable().size)
        outbox.discardRejected(1, refused)
        assertEquals("only refused entries can be discarded", 1, outbox.entries().size)
    }

    @Test
    fun `an expired token is dropped and the entry waits for a new one`() {
        dose()
        reply(401, "{}")
        assertTrue(uploader.uploadAll())
        assertNull(outbox.token(1))
        assertEquals(1, outbox.entries().size)
        outbox.setToken(1, "new")
        assertEquals(1, outbox.sendable().size)
    }

    @Test
    fun `users only see and send their own entries`() {
        dose(userId = 1)
        dose(userId = 2)
        assertEquals(1, outbox.stateJson(1).getJSONArray("entries").length())
        assertEquals(listOf(1L), outbox.sendable().map { it.userId })
        outbox.clearTokens()
        assertTrue(outbox.sendable().isEmpty())
        assertEquals(2, outbox.entries().size)
    }

    @Test
    fun `refuses to send anywhere but the tracking API`() {
        for (path in listOf("https://example.com/", "/api/auth/logout/", "/api/tracking/../auth/")) {
            assertThrows(IllegalArgumentException::class.java) {
                outbox.add("""{"clientId":"${UUID.randomUUID()}","userId":1,"kind":"meal","path":"$path","fields":{}}""")
            }
        }
    }
}

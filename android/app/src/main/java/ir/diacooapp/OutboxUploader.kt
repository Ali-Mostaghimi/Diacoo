package ir.diacooapp

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

/** Sends the entries in the [Outbox] to the server, oldest first. */
class OutboxUploader(private val outbox: Outbox, baseUrl: String) {
    private val origin = baseUrl.trimEnd('/')

    /** Returns true when nothing is left that a later attempt could send. */
    fun uploadAll(): Boolean = synchronized(lock) {
        var finished = true
        for (entry in outbox.sendable()) {
            // The token may have been dropped by the entry before this one.
            val token = outbox.token(entry.userId) ?: continue
            if (!outbox.claim(entry)) continue
            val (status, body) = try {
                send(entry, token)
            } catch (_: IOException) {
                return false
            }
            when (status) {
                // Only the API's own answers count; a Wi-Fi login page also says 200.
                200, 201 -> if (isEntry(body)) {
                    outbox.remove(entry)
                    notifyWeb("sent")
                } else {
                    finished = false
                }

                // Needs a new token, which the web app fetches when it is open.
                401, 403 -> {
                    outbox.dropToken(entry.userId, token)
                    notifyWeb("needsToken")
                }

                // The entry itself is not acceptable, so sending it again is no use.
                400, 413, 415, 422 -> {
                    outbox.markRejected(entry, firstMessage(body))
                    notifyWeb("rejected")
                }

                else -> finished = false
            }
        }
        finished
    }

    private fun send(entry: OutboxEntry, token: String): Pair<Int, String> {
        val fields = JSONObject(entry.fields.toString()).put("client_id", entry.clientId)
        val (contentType, body) =
            if (entry.photo == null) "application/json" to fields.toString().toByteArray()
            else multipart(entry, fields)

        val connection = URL(origin + entry.path).openConnection() as HttpURLConnection
        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 20_000
            connection.readTimeout = 60_000
            connection.instanceFollowRedirects = false
            connection.doOutput = true
            connection.setFixedLengthStreamingMode(body.size)
            connection.setRequestProperty("Authorization", "Bearer $token")
            connection.setRequestProperty("Accept", "application/json")
            connection.setRequestProperty("Accept-Language", entry.language)
            connection.setRequestProperty("Content-Type", contentType)
            connection.outputStream.use { it.write(body) }

            val status = connection.responseCode
            val stream = if (status < 400) connection.inputStream else connection.errorStream
            return status to (stream?.bufferedReader()?.use { it.readText() } ?: "")
        } finally {
            connection.disconnect()
        }
    }

    private fun multipart(entry: OutboxEntry, fields: JSONObject): Pair<String, ByteArray> {
        val boundary = "diacoo-${entry.clientId}"
        val extension = entry.photoType.substringAfter('/').replace("jpeg", "jpg")
        val body = ByteArrayOutputStream()
        fun write(text: String) = body.write(text.toByteArray())

        fields.keys().forEach { name ->
            write("--$boundary\r\nContent-Disposition: form-data; name=\"$name\"\r\n\r\n${fields.get(name)}\r\n")
        }
        write("--$boundary\r\nContent-Disposition: form-data; name=\"image\"; filename=\"meal.$extension\"\r\n")
        write("Content-Type: ${entry.photoType}\r\n\r\n")
        body.write(entry.photo!!.readBytes())
        write("\r\n--$boundary--\r\n")
        return "multipart/form-data; boundary=$boundary" to body.toByteArray()
    }

    private fun isEntry(body: String) =
        runCatching { JSONObject(body).has("id") }.getOrDefault(false)

    private fun notifyWeb(change: String) {
        NativeEventBridge.dispatch("outboxChanged", """{"change":"$change"}""")
    }

    companion object {
        // One upload pass at a time, also when a new worker replaces a running one.
        private val lock = Any()

        /** The first text in a Django REST framework error such as {"image": ["…"]}. */
        internal fun firstMessage(body: String): String? {
            fun find(value: Any?): String? = when (value) {
                is String -> value
                is JSONArray -> (0 until value.length()).firstNotNullOfOrNull { find(value.get(it)) }
                is JSONObject -> value.keys().asSequence().firstNotNullOfOrNull { find(value.get(it)) }
                else -> null
            }
            if (!body.trimStart().startsWith("{") && !body.trimStart().startsWith("[")) return null
            return runCatching { find(JSONTokener(body).nextValue()) }.getOrNull()
        }
    }
}

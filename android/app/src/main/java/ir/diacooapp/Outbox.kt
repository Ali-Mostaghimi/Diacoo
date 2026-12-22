package ir.diacooapp

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.util.Base64
import java.io.File
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

data class OutboxEntry(
    /** Sent as client_id, so the server keeps one copy however often it is retried. */
    val clientId: String,
    val userId: Long,
    val kind: String,
    val path: String,
    val fields: JSONObject,
    val photo: File?,
    val photoType: String,
    val language: String,
    val rejected: Boolean,
    val error: String?
)

/**
 * New entries that have not reached the server yet, in a local SQLite database
 * with their photos next to it. A row is deleted only after the server has
 * confirmed the entry.
 */
class Outbox private constructor(private val context: Context) :
    SQLiteOpenHelper(context, "diacoo_outbox.db", null, 1) {

    private val photoFolder get() = File(context.filesDir, "outbox").apply { mkdirs() }
    private val tokens get() = context.getSharedPreferences("diacoo_upload_tokens", Context.MODE_PRIVATE)

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE entries (
                position INTEGER PRIMARY KEY AUTOINCREMENT,
                client_id TEXT NOT NULL UNIQUE,
                user_id INTEGER NOT NULL,
                kind TEXT NOT NULL,
                path TEXT NOT NULL,
                fields TEXT NOT NULL,
                photo TEXT,
                photo_type TEXT NOT NULL,
                language TEXT NOT NULL,
                attempted INTEGER NOT NULL DEFAULT 0,
                rejected INTEGER NOT NULL DEFAULT 0,
                error TEXT
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    /** Stores an entry from the web app. Throws when it could not be stored. */
    fun add(rawJson: String) {
        val json = JSONObject(rawJson)
        val clientId = UUID.fromString(json.getString("clientId")).toString()
        val path = json.getString("path")
        require(path.startsWith("/api/tracking/") && ".." !in path) { "Unexpected path" }

        val photo = json.optString("photo").takeIf { it.isNotEmpty() && !json.isNull("photo") }?.let { data ->
            File(photoFolder, clientId).apply { writeBytes(Base64.decode(data, Base64.DEFAULT)) }
        }
        try {
            writableDatabase.insertOrThrow("entries", null, ContentValues().apply {
                put("client_id", clientId)
                put("user_id", json.getLong("userId"))
                put("kind", json.getString("kind"))
                put("path", path)
                put("fields", json.getJSONObject("fields").toString())
                put("photo", photo?.name)
                put("photo_type", json.optString("photoType").ifBlank { "image/jpeg" })
                put("language", json.optString("language").ifBlank { "fa" })
            })
        } catch (error: Exception) {
            photo?.delete()
            throw error
        }
    }

    fun entries(userId: Long? = null): List<OutboxEntry> {
        val where = userId?.let { "user_id = ?" }
        val args = userId?.let { arrayOf(it.toString()) }
        return readableDatabase.query("entries", null, where, args, null, null, "position").use { cursor ->
            buildList { while (cursor.moveToNext()) add(cursor.toEntry()) }
        }
    }

    /** Entries the worker can send now: not rejected, and their user is signed in. */
    fun sendable(): List<OutboxEntry> = entries().filter { !it.rejected && token(it.userId) != null }

    /** Marks the entry as on its way. False when it was withdrawn a moment earlier. */
    fun claim(entry: OutboxEntry): Boolean {
        val values = ContentValues().apply { put("attempted", 1) }
        return writableDatabase.update("entries", values, "client_id = ?", arrayOf(entry.clientId)) == 1
    }

    /** Deletes an entry that no upload has started for yet. False when it is too late. */
    fun withdraw(clientId: String): Boolean =
        writableDatabase.delete("entries", "client_id = ? AND attempted = 0", arrayOf(clientId)) == 1

    fun remove(entry: OutboxEntry) {
        writableDatabase.delete("entries", "client_id = ?", arrayOf(entry.clientId))
        entry.photo?.delete()
    }

    fun markRejected(entry: OutboxEntry, error: String?) {
        val values = ContentValues().apply {
            put("rejected", 1)
            put("error", error)
        }
        writableDatabase.update("entries", values, "client_id = ?", arrayOf(entry.clientId))
    }

    fun retryRejected(userId: Long) {
        val values = ContentValues().apply {
            put("rejected", 0)
            putNull("error")
        }
        writableDatabase.update("entries", values, "user_id = ?", arrayOf(userId.toString()))
    }

    fun discardRejected(userId: Long, clientId: String) {
        entries(userId).find { it.clientId == clientId && it.rejected }?.let(::remove)
    }

    fun stateJson(userId: Long): JSONObject {
        val list = JSONArray()
        entries(userId).forEach { entry ->
            list.put(
                JSONObject()
                    .put("clientId", entry.clientId)
                    .put("kind", entry.kind)
                    .put("date", entry.fields.optString("date"))
                    .put("time", entry.fields.optString("time"))
                    .put("rejected", entry.rejected)
                    .put("error", entry.error ?: JSONObject.NULL)
            )
        }
        return JSONObject().put("entries", list).put("hasToken", token(userId) != null)
    }

    fun token(userId: Long): String? = tokens.getString(userId.toString(), null)

    fun setToken(userId: Long, token: String) {
        tokens.edit().putString(userId.toString(), token).apply()
    }

    /** Forgets [token] unless the web app has already replaced it. */
    fun dropToken(userId: Long, token: String) {
        if (token(userId) == token) tokens.edit().remove(userId.toString()).apply()
    }

    fun clearTokens() {
        tokens.edit().clear().apply()
    }

    private fun Cursor.toEntry(): OutboxEntry {
        fun text(column: String) = getString(getColumnIndexOrThrow(column))
        return OutboxEntry(
            clientId = text("client_id"),
            userId = getLong(getColumnIndexOrThrow("user_id")),
            kind = text("kind"),
            path = text("path"),
            fields = JSONObject(text("fields")),
            photo = text("photo")?.let { File(photoFolder, it) },
            photoType = text("photo_type"),
            language = text("language"),
            rejected = getInt(getColumnIndexOrThrow("rejected")) == 1,
            error = text("error")
        )
    }

    companion object {
        @Volatile
        private var instance: Outbox? = null

        fun get(context: Context): Outbox = instance ?: synchronized(this) {
            instance ?: Outbox(context.applicationContext).also { instance = it }
        }

        /** Tests get a fresh application, and with it a fresh database, each time. */
        internal fun reset() = synchronized(this) {
            instance?.close()
            instance = null
        }
    }
}

package ir.diacooapp

import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import org.json.JSONException
import org.json.JSONObject

/**
 * Newer versions of this app, published as GitHub releases. The APK is downloaded ahead of
 * time, so that all the user has to do is confirm the installation. Android itself only
 * accepts an update signed with the same key as the installed app.
 */
object AppUpdate {
    private const val DAY_MS = 24 * 60 * 60 * 1000L
    private const val NOTIFY_AGAIN_MS = 3 * DAY_MS
    private const val MAX_APK_BYTES = 100L * 1024 * 1024
    private val lock = Any()

    /** Installing through a content URI needs Android 7. Debug builds have no update address. */
    fun isSupported(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && BuildConfig.UPDATE_URL.isNotBlank()

    /** Downloads the newest version unless this phone already has it. Throws when that fails. */
    @Throws(IOException::class)
    fun download(context: Context, manifestUrl: String) = synchronized(lock) {
        val manifest = open(manifestUrl) { it.inputStream.bufferedReader().readText() }
        val (version, apkUrl, sha256) = try {
            JSONObject(manifest).let { Triple(it.getInt("versionCode"), it.getString("apkUrl"), it.getString("sha256")) }
        } catch (error: JSONException) {
            // For example the login page of a public Wi-Fi.
            throw IOException("Not an update manifest", error)
        }
        preferences(context).edit().putLong("checkedAt", System.currentTimeMillis()).apply()
        if (version <= BuildConfig.VERSION_CODE || version == readyVersion(context)) return@synchronized

        val folder = folder(context).apply { mkdirs() }
        val partial = File(folder, "download.part")
        try {
            val actual = open(apkUrl) { save(it, partial) }
            if (!actual.equals(sha256, ignoreCase = true)) throw IOException("The downloaded update is damaged")
            val info = context.packageManager.getPackageArchiveInfo(partial.path, 0)
            if (info?.packageName != context.packageName || PackageInfoCompat.getLongVersionCode(info) != version.toLong()) {
                throw IOException("The downloaded file is not the announced update")
            }
            folder.listFiles()?.filter { it != partial }?.forEach { it.delete() }
            if (!partial.renameTo(apk(context, version))) throw IOException("Could not store the update")
        } finally {
            partial.delete()
        }
        // A newer version than the one put off or announced earlier is news again.
        preferences(context).edit().putInt("version", version).remove("snoozedUntil").remove("notifiedAt").apply()
    }

    /** The version waiting to be installed, or null. Android may clear the cache it is in. */
    fun readyVersion(context: Context): Int? = preferences(context).getInt("version", 0)
        .takeIf { it > BuildConfig.VERSION_CODE && apk(context, it).exists() }

    /** Whether to ask the user now, and not only a while after they chose "later". */
    fun shouldOffer(context: Context): Boolean =
        readyVersion(context) != null && System.currentTimeMillis() >= preferences(context).getLong("snoozedUntil", 0)

    fun snooze(context: Context) {
        preferences(context).edit().putLong("snoozedUntil", System.currentTimeMillis() + DAY_MS).apply()
    }

    /** Announces a waiting update, and again every few days for as long as it is not installed. */
    fun notifyIfDue(context: Context) {
        val now = System.currentTimeMillis()
        if (!shouldOffer(context) || now - preferences(context).getLong("notifiedAt", 0) < NOTIFY_AGAIN_MS) return
        preferences(context).edit().putLong("notifiedAt", now).apply()
        NotificationHelper.showUpdate(context, isPersian(context))
    }

    fun checkedRecently(context: Context, withinMs: Long): Boolean =
        System.currentTimeMillis() - preferences(context).getLong("checkedAt", 0) in 0 until withinMs

    /** Opens Android's own installation prompt, which also asks for the permission it needs. */
    fun installIntent(context: Context): Intent? {
        val version = readyVersion(context) ?: return null
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", apk(context, version))
        return Intent(Intent.ACTION_VIEW)
            .setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }

    /** After the update is installed. Leaves a download that is still running alone. */
    fun cleanUp(context: Context) {
        val version = preferences(context).getInt("version", 0)
        if (version == 0 || version > BuildConfig.VERSION_CODE) return
        apk(context, version).delete()
        preferences(context).edit().remove("version").apply()
        NotificationHelper.cancel(context, NotificationHelper.UPDATE_ID)
    }

    /** The app's language, as the web app last sent it along with the reminders. */
    fun isPersian(context: Context): Boolean =
        AlarmStorage.all(context).firstNotNullOfOrNull { it.quickLog?.optString("language")?.ifEmpty { null } } != "en"

    private fun folder(context: Context) = File(context.cacheDir, "updates")

    private fun apk(context: Context, version: Int) = File(folder(context), "Diacoo-$version.apk")

    private fun preferences(context: Context) = context.getSharedPreferences("diacoo_update", Context.MODE_PRIVATE)

    private fun <T> open(url: String, read: (HttpURLConnection) -> T): T {
        // GitHub redirects downloads to its storage, which HttpURLConnection follows.
        val connection = URL(url).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 20_000
            connection.readTimeout = 60_000
            connection.useCaches = false
            if (connection.responseCode != 200) throw IOException("HTTP ${connection.responseCode} for the update")
            return read(connection)
        } finally {
            connection.disconnect()
        }
    }

    /** Writes the response to the file and returns its SHA-256. */
    private fun save(connection: HttpURLConnection, file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        var total = 0L
        connection.inputStream.use { input ->
            file.outputStream().use { output ->
                val buffer = ByteArray(64 * 1024)
                while (true) {
                    val count = input.read(buffer)
                    if (count < 0) break
                    total += count
                    if (total > MAX_APK_BYTES) throw IOException("The update is too large")
                    digest.update(buffer, 0, count)
                    output.write(buffer, 0, count)
                }
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }
}

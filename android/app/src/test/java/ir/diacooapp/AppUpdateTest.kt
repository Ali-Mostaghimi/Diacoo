package ir.diacooapp

import android.Manifest
import android.app.AlertDialog
import android.app.Application
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import androidx.test.core.app.ApplicationProvider
import androidx.work.testing.WorkManagerTestInitHelper
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowDialog

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AppUpdateTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val server = MockWebServer()
    private val next = BuildConfig.VERSION_CODE + 1
    private val apk = "the new version"
    private val notifications = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    @Before
    fun setUp() {
        resetFileProvider()
        WorkManagerTestInitHelper.initializeTestWorkManager(context)
        shadowOf(context as Application).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        server.start()
    }

    @After
    fun tearDown() = server.shutdown()

    private fun manifest(version: Int, content: String = apk) {
        val sha = MessageDigest.getInstance("SHA-256").digest(content.toByteArray()).joinToString("") { "%02x".format(it) }
        server.enqueue(MockResponse().setBody("""{"versionCode":$version,"versionName":"1.0.$version","apkUrl":"${server.url("/Diacoo.apk")}","sha256":"$sha"}"""))
    }

    private fun announce(version: Int = next, name: String = context.packageName) {
        val info = PackageInfo().apply { packageName = name; versionCode = version }
        shadowOf(context.packageManager).setPackageArchiveInfo(File(context.cacheDir, "updates/download.part").path, info)
    }

    private fun download() = AppUpdate.download(context, server.url("/latest.json").toString())

    private fun downloadNext() {
        announce()
        manifest(next)
        server.enqueue(MockResponse().setBody(apk))
        download()
    }

    @Test
    fun `downloads a newer version once`() {
        downloadNext()
        assertEquals(next, AppUpdate.readyVersion(context))
        manifest(next)
        download()
        assertEquals(3, server.requestCount)

        val install = AppUpdate.installIntent(context)!!
        assertEquals("application/vnd.android.package-archive", install.type)
        assertEquals("content://ir.diacooapp.files/updates/Diacoo-$next.apk", install.data.toString())
        assertTrue(install.flags and Intent.FLAG_GRANT_READ_URI_PERMISSION != 0)
    }

    @Test
    fun `the installed version is not an update`() {
        manifest(BuildConfig.VERSION_CODE)
        download()
        assertEquals(1, server.requestCount)
        assertNull(AppUpdate.readyVersion(context))
        assertNull(AppUpdate.installIntent(context))
    }

    @Test
    fun `refuses damaged and foreign files`() {
        announce()
        manifest(next)
        server.enqueue(MockResponse().setBody("cut o"))
        assertThrows(IOException::class.java) { download() }

        announce(name = "some.other.app")
        manifest(next)
        server.enqueue(MockResponse().setBody(apk))
        assertThrows(IOException::class.java) { download() }

        server.enqueue(MockResponse().setBody("<html>Log in to the Wi-Fi</html>"))
        assertThrows(IOException::class.java) { download() }
        assertNull(AppUpdate.readyVersion(context))
        assertTrue(File(context.cacheDir, "updates").listFiles().orEmpty().isEmpty())
    }

    @Test
    fun `announces an update once, and the notification opens the installation`() {
        AppUpdate.notifyIfDue(context)
        assertTrue(shadowOf(notifications).allNotifications.isEmpty())

        downloadNext()
        AppUpdate.notifyIfDue(context)
        val shown = shadowOf(notifications).allNotifications.single()
        assertEquals("نسخه‌ی جدید دیاکو آماده است", shadowOf(shown).contentTitle)
        notifications.cancelAll()
        AppUpdate.notifyIfDue(context)
        assertTrue(shadowOf(notifications).allNotifications.isEmpty())

        val activity = Robolectric.buildActivity(MainActivity::class.java, shadowOf(shown.contentIntent).savedIntent).setup().get()
        var started = shadowOf(activity).nextStartedActivity
        while (started != null && started.action != Intent.ACTION_VIEW) started = shadowOf(activity).nextStartedActivity
        assertNotNull(started)
        assertNull(ShadowDialog.getLatestDialog())
    }

    @Test
    fun `the open app asks, and not again after later`() {
        downloadNext()
        Robolectric.buildActivity(MainActivity::class.java).setup()
        val dialog = ShadowDialog.getLatestDialog() as AlertDialog
        assertTrue(dialog.isShowing)
        dialog.getButton(AlertDialog.BUTTON_NEGATIVE).performClick()
        shadowOf(android.os.Looper.getMainLooper()).idle()
        assertFalse(AppUpdate.shouldOffer(context))
        assertNotNull(AppUpdate.readyVersion(context))
    }

    @Test
    fun `removes the file once its version is installed, not before`() {
        downloadNext()
        AppUpdate.cleanUp(context)
        assertEquals(next, AppUpdate.readyVersion(context))

        val installed = File(context.cacheDir, "updates/Diacoo-${BuildConfig.VERSION_CODE}.apk").apply { writeText(apk) }
        context.getSharedPreferences("diacoo_update", Context.MODE_PRIVATE).edit().putInt("version", BuildConfig.VERSION_CODE).commit()
        AppUpdate.cleanUp(context)
        assertFalse(installed.exists())
    }

    @Test
    fun `does not ask over a form`() {
        downloadNext()
        val intent = Intent(Intent.ACTION_MAIN).putExtra(Constants.EXTRA_ROUTE, "#/log/meal")
        val controller = Robolectric.buildActivity(MainActivity::class.java, intent).setup()
        controller.pause().resume()
        assertNull(ShadowDialog.getLatestDialog())
    }
}

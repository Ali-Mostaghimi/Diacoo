package ir.diacooapp

import android.app.Activity
import android.app.AlarmManager
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.ViewGroup
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class MainActivityTest {
    private fun launch(intent: Intent? = null): Pair<MainActivity, WebView> {
        val controller = if (intent == null) Robolectric.buildActivity(MainActivity::class.java)
        else Robolectric.buildActivity(MainActivity::class.java, intent)
        val activity = controller.setup().get()
        val webView = (activity.findViewById<ViewGroup>(android.R.id.content)).getChildAt(0) as WebView
        return activity to webView
    }

    @Test
    fun `loads the web app with the native bridge`() {
        val (_, webView) = launch()
        assertEquals(BuildConfig.WEB_APP_URL, shadowOf(webView).lastLoadedUrl)
        assertNotNull(shadowOf(webView).getJavascriptInterface(Constants.BRIDGE_NAME))
        assertTrue(webView.settings.javaScriptEnabled)
        assertTrue(webView.settings.domStorageEnabled)
    }

    @Test
    fun `a tapped notification opens its form`() {
        val intent = Intent(Intent.ACTION_MAIN).putExtra(Constants.EXTRA_ROUTE, "#/log/meal")
        val (_, webView) = launch(intent)
        assertEquals("${BuildConfig.WEB_APP_URL.trimEnd('/')}/#/log/meal", shadowOf(webView).lastLoadedUrl)
    }

    @Test
    fun `the bridge stores and schedules reminders from the web app, and cancels them`() {
        val (activity, _) = launch()
        val bridge = DiacooJavascriptBridge(activity)
        val future = System.currentTimeMillis() + 3_600_000
        bridge.scheduleAlarm(
            """[{"id":"glucose_fasting","type":"glucose","tag":"fasting","title":"Diacoo","body":"b","triggerEpochMs":$future},
                {"id":"lantus_daily","type":"insulin","title":"Diacoo","body":"b","triggerEpochMs":$future}]"""
        )
        val alarms = activity.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        assertEquals(setOf("glucose_fasting", "lantus_daily"), AlarmStorage.all(activity).map { it.id }.toSet())
        assertEquals(2, shadowOf(alarms).scheduledAlarms.size)

        bridge.cancelAlarm("glucose_fasting")
        assertEquals(listOf("lantus_daily"), AlarmStorage.all(activity).map { it.id })
        assertEquals(1, shadowOf(alarms).scheduledAlarms.size)
    }

    @Test
    fun `a file input opens the system picker and receives the chosen photo`() {
        val (activity, webView) = launch()
        var received: Array<Uri>? = arrayOf()
        val callback = ValueCallback<Array<Uri>?> { received = it }
        val params = object : WebChromeClient.FileChooserParams() {
            override fun getMode() = MODE_OPEN
            override fun getAcceptTypes() = arrayOf("image/*")
            override fun isCaptureEnabled() = false
            override fun getTitle(): CharSequence? = null
            override fun getFilenameHint(): String? = null
            override fun createIntent() = Intent(Intent.ACTION_GET_CONTENT).setType("image/*")
        }

        @Suppress("UNCHECKED_CAST")
        val handled = shadowOf(webView).webChromeClient!!.onShowFileChooser(webView, callback as ValueCallback<Array<Uri>>, params)
        assertTrue(handled)

        val started = shadowOf(activity).nextStartedActivityForResult
        assertEquals(Intent.ACTION_GET_CONTENT, started.intent.action)

        val photo = Uri.parse("content://media/external/images/1")
        shadowOf(activity).receiveResult(started.intent, Activity.RESULT_OK, Intent().setData(photo))
        assertArrayEquals(arrayOf(photo), received)
    }

    @Test
    fun `reads picker results, including several files and cancellation`() {
        val one = Uri.parse("content://a/1")
        val two = Uri.parse("content://a/2")
        assertArrayEquals(arrayOf(one), pickedFiles(Activity.RESULT_OK, Intent().setData(one)))

        val many = Intent().apply {
            clipData = ClipData.newRawUri("photos", one).apply { addItem(ClipData.Item(two)) }
        }
        assertArrayEquals(arrayOf(one, two), pickedFiles(Activity.RESULT_OK, many))

        assertNull(pickedFiles(Activity.RESULT_CANCELED, Intent().setData(one)))
        assertNull(pickedFiles(Activity.RESULT_OK, null))
    }
}

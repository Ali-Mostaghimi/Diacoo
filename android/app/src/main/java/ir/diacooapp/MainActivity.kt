package ir.diacooapp

import android.Manifest
import android.app.AlarmManager
import android.content.pm.ApplicationInfo
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.ViewGroup
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView

    private val notificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            NativeEventBridge.dispatch(
                "notificationPermission",
                """{"granted":$granted}"""
            )
        }

    // The page's <input type="file"> (meal photos) goes through the system picker.
    private var pendingFileCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            pendingFileCallback?.onReceiveValue(pickedFiles(result.resultCode, result.data))
            pendingFileCallback = null
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        NotificationHelper.ensureChannels(this)

        webView = createWebView()
        setContentView(
            webView,
            ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        onBackPressedDispatcher.addCallback(this) {
            if (webView.canGoBack()) {
                webView.goBack()
            } else {
                finish()
            }
        }

        maybeRequestNotificationPermission()
    }

    override fun onResume() {
        super.onResume()
        NativeEventBridge.attach(webView)
        handleIncomingRoute(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingRoute(intent)
    }

    override fun onDestroy() {
        NativeEventBridge.detach(webView)
        webView.removeJavascriptInterface(Constants.BRIDGE_NAME)
        webView.destroy()
        super.onDestroy()
    }

    fun requestExactAlarmPermissionFromBridge() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val alarmManager = getSystemService(Context.ALARM_SERVICE) as AlarmManager
            if (!alarmManager.canScheduleExactAlarms()) {
                val intent = Intent(
                    Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:$packageName")
                )
                startActivity(intent)
            }
        }
        maybeRequestNotificationPermission()
    }

    fun requestNotificationPermissionFromBridge() {
        maybeRequestNotificationPermission()
    }

    private fun createWebView(): WebView {
        return WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.allowFileAccessFromFileURLs = false
            settings.allowUniversalAccessFromFileURLs = false
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    pendingFileCallback?.onReceiveValue(null)
                    pendingFileCallback = filePathCallback
                    val chooser = fileChooserParams?.createIntent()
                        ?: Intent(Intent.ACTION_GET_CONTENT).setType("image/*")
                    return try {
                        fileChooserLauncher.launch(chooser)
                        true
                    } catch (error: android.content.ActivityNotFoundException) {
                        pendingFileCallback = null
                        false
                    }
                }
            }
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    handleIncomingRoute(intent)
                }
            }

            addJavascriptInterface(
                DiacooJavascriptBridge(this@MainActivity),
                Constants.BRIDGE_NAME
            )

            val isDebuggable = applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
            WebView.setWebContentsDebuggingEnabled(isDebuggable)
            if (Constants.WEB_APP_URL.isNotBlank()) {
                loadUrl(Constants.WEB_APP_URL)
            }
        }
    }

    private fun handleIncomingRoute(intent: Intent?) {
        val route = intent?.getStringExtra(Constants.EXTRA_ROUTE) ?: return
        if (Constants.WEB_APP_URL.isBlank()) return

        val targetUrl = "${Constants.WEB_APP_URL.trimEnd('/')}/${route.trimStart('/')}"
        if (webView.url != targetUrl) {
            webView.loadUrl(targetUrl)
        }
    }

    private fun maybeRequestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val isGranted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED

            if (!isGranted) {
                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }
}

/**
 * The files a picker returned, or null when it was cancelled. Read straight
 * from the result instead of FileChooserParams.parseResult, which depends on
 * the device's WebView implementation.
 */
internal fun pickedFiles(resultCode: Int, data: Intent?): Array<Uri>? {
    if (resultCode != android.app.Activity.RESULT_OK || data == null) return null
    data.clipData?.takeIf { it.itemCount > 0 }?.let { clip ->
        return Array(clip.itemCount) { index -> clip.getItemAt(index).uri }
    }
    return data.data?.let { arrayOf(it) }
}

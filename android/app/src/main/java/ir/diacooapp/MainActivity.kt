package ir.diacooapp

import android.Manifest
import android.app.Activity
import android.app.AlarmManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.pm.ApplicationInfo
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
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
import androidx.core.content.FileProvider
import java.io.File

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView

    private val notificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            NativeEventBridge.dispatch(
                "notificationPermission",
                """{"granted":$granted}"""
            )
        }

    // The page's <input type="file"> (meal photos) goes through the system picker,
    // or straight to the camera when the input has the capture attribute.
    private var pendingFileCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            pendingFileCallback?.onReceiveValue(pickedFiles(result.resultCode, result.data))
            pendingFileCallback = null
        }

    private var pendingPhoto: Uri? = null

    private val cameraLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            // The camera writes to the file it was given and returns no data.
            val photo = pendingPhoto.takeIf { result.resultCode == Activity.RESULT_OK }
            pendingFileCallback?.onReceiveValue(photo?.let { arrayOf(it) })
            pendingFileCallback = null
            pendingPhoto = null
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

    override fun onStart() {
        super.onStart()
        isVisible = true
        NotificationHelper.cancel(this, NotificationHelper.UPLOAD_PROBLEM_ID)
    }

    override fun onStop() {
        isVisible = false
        super.onStop()
    }

    override fun onResume() {
        super.onResume()
        NativeEventBridge.attach(webView)
        handleIncomingRoute(intent)
        UploadWorker.startIfNeeded(this)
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
                    if (fileChooserParams?.isCaptureEnabled == true && openCamera()) return true
                    val chooser = fileChooserParams?.createIntent()
                        ?: Intent(Intent.ACTION_GET_CONTENT).setType("image/*")
                    return try {
                        fileChooserLauncher.launch(chooser)
                        true
                    } catch (_: ActivityNotFoundException) {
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

    /** Opens the camera app for a new photo. False when the phone has none. */
    private fun openCamera(): Boolean {
        val folder = File(cacheDir, "camera").apply { mkdirs() }
        // Earlier photos are already saved or uploaded by now.
        folder.listFiles()?.forEach { it.delete() }
        val file = File(folder, "meal_${System.currentTimeMillis()}.jpg")
        val photo = FileProvider.getUriForFile(this, "$packageName.files", file)
        val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
            putExtra(MediaStore.EXTRA_OUTPUT, photo)
            clipData = ClipData.newRawUri("", photo)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        }
        return try {
            pendingPhoto = photo
            cameraLauncher.launch(intent)
            true
        } catch (_: ActivityNotFoundException) {
            pendingPhoto = null
            false
        }
    }

    private fun handleIncomingRoute(intent: Intent?) {
        val route = intent?.getStringExtra(Constants.EXTRA_ROUTE) ?: return
        if (Constants.WEB_APP_URL.isBlank()) return
        // Once only: coming back from the camera or the picker resumes the
        // activity too, and must not leave the form the user is filling in.
        intent.removeExtra(Constants.EXTRA_ROUTE)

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

    companion object {
        /** Whether the user is looking at the app, which then shows unsent entries itself. */
        @Volatile
        var isVisible = false
            private set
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

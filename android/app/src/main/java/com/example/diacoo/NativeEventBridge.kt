package com.example.diacoo

import android.webkit.WebView
import java.lang.ref.WeakReference
import org.json.JSONObject

object NativeEventBridge {
    private var webViewRef: WeakReference<WebView>? = null

    fun attach(webView: WebView) {
        webViewRef = WeakReference(webView)
    }

    fun detach(webView: WebView) {
        val current = webViewRef?.get()
        if (current === webView) {
            webViewRef = null
        }
    }

    fun dispatch(eventName: String, payloadJson: String) {
        val escapedPayload = JSONObject.quote(payloadJson)
        webViewRef?.get()?.post {
            webViewRef?.get()?.evaluateJavascript(
                """
                window.dispatchEvent(
                  new CustomEvent(
                    'diacoo-native',
                    { detail: { event: '$eventName', payload: JSON.parse($escapedPayload) } }
                  )
                );
                """.trimIndent(),
                null
            )
        }
    }
}

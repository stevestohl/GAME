package org.gametemple.cast

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.webkit.WebView
import androidx.core.net.toUri
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/**
 * 🌐 The website the app runs, and the web views that show it. The iPhone app's matching pieces are
 * CastCoordinator.baseURL and WebViews.swift.
 */
object Site {
    private const val DEFAULT_BASE_URL = "https://game-temple.org"

    /** Lets the website tell it's running in the app (src/inApp.js), the same way the iPhone app does */
    private const val APP_NAME_FOR_USER_AGENT = "GameTempleApp/0.1"

    /**
     * The site the app runs. Debug builds can point it at the test server on this Mac for one launch:
     * adb shell am start -n org.gametemple.cast/.PhoneActivity --es GTBaseURL http://localhost:5005
     */
    fun baseUrl(intent: Intent): Uri {
        val override = if (BuildConfig.DEBUG) intent.getStringExtra("GTBaseURL") else null
        return (override ?: DEFAULT_BASE_URL).trimEnd('/').toUri()
    }

    /** A page of the site, like "home" or "join?room=CABC" */
    fun page(base: Uri, path: String): String = "$base/${path.trimStart('/')}"

    /** Whether a web address is the site's own (with or without www.) */
    fun isOurs(url: Uri, base: Uri): Boolean {
        val host = url.host?.lowercase() ?: return false
        val ours = base.host?.lowercase() ?: return false
        return host == ours || host == "www.$ours"
    }

    /** A web view for the phone. (The TV's will add its own scripts.) */
    @SuppressLint("SetJavaScriptEnabled")
    fun makeWebView(context: Context, base: Uri): WebView {
        val webView = WebView(context)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            // The narrator and music start on their own, as they do in the iPhone app
            mediaPlaybackRequiresUserGesture = false
            userAgentString = "$userAgentString $APP_NAME_FOR_USER_AGENT"
        }
        webView.setBackgroundColor(Color.TRANSPARENT)   // the navy behind it shows until the page draws
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            val origins = setOf(origin(base))
            WebViewCompat.addDocumentStartJavaScript(webView, SKIP_KEEP_AWAKE_VIDEO, origins)
            WebViewCompat.addDocumentStartJavaScript(webView, tidy(hiding = ".cc-lobby-tip"), origins)
        }
        return webView
    }

    /** "https://game-temple.org", or "http://localhost:5005" for the test server */
    private fun origin(base: Uri): String {
        val port = if (base.port != -1) ":${base.port}" else ""
        return "${base.scheme}://${base.host}$port"
    }

    /**
     * The app keeps the phone awake itself (PhoneActivity), so the website's keep-awake video
     * (src/hooks/useWakeLock.js) isn't needed. This quietly skips just that video: a hidden data: video,
     * which nothing else on the site uses.
     */
    private const val SKIP_KEEP_AWAKE_VIDEO = """
        (() => {
            const play = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function (...args) {
                const isKeepAwake = this.tagName === 'VIDEO'
                    && this.getAttribute('aria-hidden') === 'true'
                    && (this.currentSrc || this.src || '').startsWith('data:video/');
                return isKeepAwake ? Promise.resolve() : play.apply(this, args);
            };
        })();
    """

    /**
     * The lobby's tips are for the website in a browser: turn off Battery Saver, and hide the browser bar.
     * In the app the screen stays awake by itself and there's no browser bar, so leave them out.
     */
    private fun tidy(hiding: String) = """
        (() => {
            const add = () => {
                const style = document.createElement('style');
                style.textContent = '$hiding { display: none !important; }';
                (document.head || document.documentElement).appendChild(style);
            };
            if (document.documentElement) add();
            else document.addEventListener('DOMContentLoaded', add, { once: true });
        })();
    """
}

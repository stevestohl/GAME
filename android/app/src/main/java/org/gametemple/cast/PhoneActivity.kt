package org.gametemple.cast

import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.WindowManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import kotlin.math.max

private const val TAG = "GameTemple"

/**
 * 📱 Game Temple, as an Android app: the phone runs the website. (The TV's own screen comes next, the way the
 * iPhone app's PhoneViewController and CastCoordinator do it.)
 */
class PhoneActivity : ComponentActivity() {
    private lateinit var base: Uri
    private lateinit var frame: FrameLayout
    private lateinit var webView: WebView
    /** The page showing now, to bring back if Android closes the page */
    private var currentUrl: String? = null

    /** ◀ Android's back gesture goes back a page in the site, and leaves the app from the first page */
    private val backAPage = object : OnBackPressedCallback(false) {
        override fun handleOnBackPressed() = webView.goBack()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        // The page reaches under the clock and the gesture bar, with white icons over the site's navy
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
        )
        super.onCreate(savedInstanceState)
        // A game is running: the phone shouldn't go to sleep under it
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        // The volume buttons turn the game's sound up and down, even between sounds
        volumeControlStream = AudioManager.STREAM_MUSIC
        // Debug builds can be looked inside from Chrome on the Mac (chrome://inspect)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        base = Site.baseUrl(intent)
        frame = FrameLayout(this)
        setContentView(frame)
        // Keep the page clear of the clock, the camera cutout, the gesture bar and the keyboard
        ViewCompat.setOnApplyWindowInsetsListener(frame) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val keyboard = insets.getInsets(WindowInsetsCompat.Type.ime())
            view.setPadding(bars.left, bars.top, bars.right, max(bars.bottom, keyboard.bottom))
            WindowInsetsCompat.CONSUMED
        }
        onBackPressedDispatcher.addCallback(this, backAPage)

        showWebView()
        load(Site.page(base, "home"))
        if (BuildConfig.DEBUG) {
            // --es GTStartPath "/couchcast?room=TEST&role=caster": a moment after Home, go to another page,
            // like a game's TV page, without tapping through the site
            intent.getStringExtra("GTStartPath")?.let { path ->
                frame.postDelayed({ load(Site.page(base, path)) }, 2000)
            }
        }
    }

    fun load(url: String) {
        webView.loadUrl(url)
    }

    private fun showWebView() {
        webView = Site.makeWebView(this, base)
        webView.webViewClient = PhoneClient()
        // Lets the site's pop-up messages (alert and confirm) show
        webView.webChromeClient = WebChromeClient()
        frame.addView(webView, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    private inner class PhoneClient : WebViewClient() {
        /** The site's own pages stay here; another website, an email address or a phone number opens in Android's own app */
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            // Something inside the page (like a video) is its own business
            if (!request.isForMainFrame) return false
            val url = request.url
            when (url.scheme?.lowercase()) {
                "http", "https" -> if (Site.isOurs(url, base)) return false
                "about", "blob", "data" -> return false
            }
            if (request.hasGesture() || url.scheme?.lowercase() in setOf("http", "https")) {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE))
                } catch (_: ActivityNotFoundException) {
                    Log.w(TAG, "Nothing on this phone opens $url")
                }
            }
            return true
        }

        /** The site changes pages without reloading: this follows its address either way */
        override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
            currentUrl = url
            backAPage.isEnabled = view.canGoBack()
        }

        /**
         * Android closed the page to save memory (or it crashed), which would close the app too. Bring it back
         * instead, on the same page: a game rejoins by itself.
         */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            Log.w(TAG, "The page went away (crashed: ${detail.didCrash()}), bringing it back")
            frame.removeView(view)
            view.destroy()
            showWebView()
            load(currentUrl ?: Site.page(base, "home"))
            return true
        }
    }
}

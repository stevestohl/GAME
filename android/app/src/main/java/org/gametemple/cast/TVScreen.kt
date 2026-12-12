package org.gametemple.cast

import android.app.Presentation
import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.util.TypedValue
import android.view.Display
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.WindowManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.core.net.toUri
import org.json.JSONArray
import org.json.JSONObject

/**
 * 📺 The TV as a second screen: a cast game's TV page, or a "start a game on your phone" card between games. It's
 * Android's own screen for a second display (a Presentation), the way the iPhone app's TVViewController is the
 * AirPlay screen. Nobody can touch this screen, so its buttons are pressed through the phone's TV remote. (A
 * Chromecast is the other kind of TV: CastTV.)
 */
class TVScreen(
    outer: Context,
    display: Display,
    private val base: Uri,
    private val coordinator: CastCoordinator,
) : Presentation(outer, display), TV {

    private lateinit var frame: FrameLayout
    private lateinit var waiting: TextView
    private lateinit var webView: WebView
    /** The game page this TV should be showing (null between games) */
    private var wanted: String? = null
    private val main = Handler(Looper.getMainLooper())
    private var retry: Runnable? = null

    /**
     * 🔊 The timer music and sound effects come from the page's audio engine, which only starts after a tap, and
     * nobody can tap a TV. The page switches it on for any tap, and a tap sent from the app counts: so send one now
     * and then (it's also how the sound comes back if it's ever paused).
     */
    private val soundWake = object : Runnable {
        override fun run() {
            webView.evaluateJavascript(Site.WAKE_SOUND, null)
            main.postDelayed(this, 3000)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // The TV stays on, and the phone keeps the keyboard and the taps: this screen can't be touched
        window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE)
        frame = FrameLayout(context)
        frame.setBackgroundColor(context.getColor(R.color.tv_blue))
        waiting = TextView(context).apply {
            setText(R.string.tv_waiting)
            gravity = Gravity.CENTER
            setTextColor(context.getColor(android.R.color.white))
            // Sized to the TV, like the iPhone app's 44-point text on a 1920-point screen
            setTextSize(TypedValue.COMPLEX_UNIT_PX, context.resources.displayMetrics.widthPixels * 46f / 1920f)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            val margin = context.resources.displayMetrics.widthPixels / 32
            setPadding(margin, margin, margin, margin)
        }
        frame.addView(waiting, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        addWebView()
        setContentView(frame)
        Log.i(TAG, "TV screen: ${context.resources.displayMetrics.widthPixels}×${context.resources.displayMetrics.heightPixels}")
    }

    private fun addWebView() {
        webView = Site.makeWebView(context, base, isTV = true)
        webView.webViewClient = TVClient()
        webView.visibility = View.INVISIBLE
        // Nobody scrolls a TV
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        frame.addView(webView, 0, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    }

    override val name: String get() = display.name

    override fun show(url: String) {
        retry?.let(main::removeCallbacks)
        wanted = url
        waiting.visibility = View.INVISIBLE
        webView.visibility = View.VISIBLE
        webView.loadUrl(url)
        main.removeCallbacks(soundWake)
        main.postDelayed(soundWake, 3000)
    }

    override fun showWaiting() {
        main.removeCallbacks(soundWake)
        retry?.let(main::removeCallbacks)
        wanted = null
        waiting.setText(R.string.tv_waiting)
        webView.visibility = View.INVISIBLE
        waiting.visibility = View.VISIBLE
        webView.loadUrl("about:blank")
    }

    /** The buttons on the TV's screen, for the phone's TV remote */
    override fun listButtons(done: (List<RemoteButton>) -> Unit) {
        if (webView.visibility != View.VISIBLE) return done(emptyList())
        webView.evaluateJavascript(Site.LIST_BUTTONS) { json ->
            val rows = runCatching { JSONArray(json) }.getOrNull() ?: JSONArray()
            done((0 until rows.length()).mapNotNull { i ->
                val row = rows.optJSONObject(i) ?: return@mapNotNull null
                RemoteButton(row.optString("id"), row.optString("label")).takeIf { it.id.isNotEmpty() && it.label.isNotEmpty() }
            })
        }
    }

    /** ⏸️ Whether the TV's game can be paused or resumed right now: "Pause the game", "Resume the game", or "" (neither) */
    override fun pauseState(done: (String) -> Unit) {
        if (webView.visibility != View.VISIBLE) return done("")
        webView.evaluateJavascript(Site.PAUSE_STATE) { json -> done(jsString(json)) }
    }

    override fun tapPause() = webView.evaluateJavascript(Site.TAP_PAUSE, null)

    override fun tapButton(id: String) {
        Site.tapButton(id)?.let { webView.evaluateJavascript(it, null) }
    }

    /** 🔊 Plays a beep, then a few seconds of lobby music, from the TV's page, and reports whether each was allowed */
    override fun soundCheck(done: (String) -> Unit) {
        webView.evaluateJavascript(Site.soundCheck(Site.page(base, "audio/LobbyMusic.mp3")), null)
        var tries = 0
        val poll = object : Runnable {
            override fun run() {
                webView.evaluateJavascript(Site.SOUND_CHECK_RESULT) { json ->
                    val rows = runCatching { JSONObject(jsString(json)) }.getOrNull()
                    if (rows == null && ++tries < 20) {
                        main.postDelayed(this, 500)
                        return@evaluateJavascript
                    }
                    fun text(key: String) = rows?.optString(key)?.takeIf { it.isNotEmpty() } ?: "didn't run"
                    done("Beep: ${text("beep")}\nMusic file: ${text("music")}\nThe TV's music button: ${text("musicSwitch")}")
                }
            }
        }
        main.postDelayed(poll, 1500)
    }

    /** The screen went away (the TV was disconnected, or the app closed it) */
    override fun onStop() {
        super.onStop()
        main.removeCallbacksAndMessages(null)
        webView.destroy()
    }

    /** evaluateJavascript hands back JSON: a string comes in quotes */
    private fun jsString(json: String?): String =
        runCatching { JSONArray("[$json]").optString(0) }.getOrNull()?.takeIf { it != "null" } ?: ""

    private inner class TVClient : WebViewClient() {
        /** The TV only shows the site: anything else waits for the phone */
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url
            return request.isForMainFrame && url.scheme in setOf("http", "https") && !Site.isOurs(url, base)
        }

        override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
            url ?: return
            // A game page that couldn't load leaves the blank page showing: it's still this TV's game
            if (url.startsWith("about:") && wanted != null) return
            coordinator.tvDidShow(url.toUri())
        }

        override fun onPageCommitVisible(view: WebView, url: String?) {
            if (wanted == null || url == null || url.startsWith("about:")) return
            waiting.visibility = View.INVISIBLE
            webView.visibility = View.VISIBLE
        }

        /** 📡 Nobody can tap "Try Again" on a TV: it says what's wrong, and keeps trying */
        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (!request.isForMainFrame) return
            val url = wanted ?: return
            Log.w(TAG, "TV page didn't load: ${error.errorCode} ${error.description}")
            waiting.setText(R.string.tv_offline)
            waiting.visibility = View.VISIBLE
            webView.visibility = View.INVISIBLE
            retry?.let(main::removeCallbacks)
            val again = Runnable { if (wanted == url) webView.loadUrl(url) }
            retry = again
            main.postDelayed(again, 3000)
        }

        /** Android closed the TV's page to save memory (or it crashed), which leaves the TV blank: bring the game back */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            Log.w(TAG, "The TV's page went away (crashed: ${detail.didCrash()}), bringing it back")
            frame.removeView(view)
            view.destroy()
            addWebView()
            wanted?.let(::show) ?: showWaiting()
            return true
        }
    }
}

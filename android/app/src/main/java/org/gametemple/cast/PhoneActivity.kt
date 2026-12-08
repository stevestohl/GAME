package org.gametemple.cast

import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.hardware.display.DisplayManager
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.PopupMenu
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.net.toUri
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import kotlin.math.max

/**
 * 📱 Game Temple, as an Android app. The phone runs the website, and when a TV is connected as a second screen
 * (a Samsung phone's Smart View, for example), the TV gets its own screen instead of a copy of the phone's: the
 * cast game's TV page goes there, and the phone becomes the host's player controller. See CastCoordinator for how
 * a game moves to the TV. While a TV is connected the phone has two round buttons in the lower left: ☰ lists the
 * buttons on the TV's screen (Play Again, Home...) and taps them, and ⏸️ pauses the game.
 */
class PhoneActivity : ComponentActivity(), PhoneScreen {
    private lateinit var base: Uri
    private lateinit var frame: FrameLayout
    private lateinit var webView: WebView
    private lateinit var coordinator: CastCoordinator
    private lateinit var displays: DisplayManager
    private val main = Handler(Looper.getMainLooper())

    override var currentUrl: String? = null
        private set

    /** ◀ Android's back gesture goes back a page in the site, and leaves the app from the first page */
    private val backAPage = object : OnBackPressedCallback(false) {
        override fun handleOnBackPressed() = webView.goBack()
    }

    // The TV's buttons on the phone
    private lateinit var tvButtons: LinearLayout
    private lateinit var remoteButton: ImageButton
    private lateinit var pauseButton: ImageButton
    /** What the pause button was last set to show ("Pause the game", "Resume the game", or "" for hidden) */
    private var shownPauseState: String? = null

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
        coordinator = CastCoordinator(base, this)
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
        addTVButtons()
        load(Site.page(base, "home"))
        if (BuildConfig.DEBUG) {
            // --es GTStartPath "/couchcast?room=TEST&role=caster": a moment after Home, go to another page,
            // like a game's TV page, without tapping through the site
            intent.getStringExtra("GTStartPath")?.let { path ->
                main.postDelayed({ load(Site.page(base, path)) }, 2000)
            }
        }

        displays = getSystemService(DisplayManager::class.java)
        displays.registerDisplayListener(displayWatch, main)
    }

    override fun onStart() {
        super.onStart()
        onScreen = true
        updateTV()
    }

    override fun onStop() {
        onScreen = false
        super.onStop()
    }

    override fun onDestroy() {
        displays.unregisterDisplayListener(displayWatch)
        main.removeCallbacksAndMessages(null)
        coordinator.stop()
        coordinator.tv?.dismiss()
        webView.destroy()
        super.onDestroy()
    }

    override fun load(url: String) {
        webView.loadUrl(url)
    }

    private fun showWebView() {
        webView = Site.makeWebView(this, base)
        webView.webViewClient = PhoneClient()
        // Lets the site's pop-up messages (alert and confirm) show
        webView.webChromeClient = WebChromeClient()
        // Underneath the TV buttons
        frame.addView(webView, 0, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    }

    // MARK: - 📺 The TV

    /** Between onStart and onStop. (The activity's lifecycle state only says STARTED once onStart has finished.) */
    private var onScreen = false

    /** A TV screen came, went or changed */
    private val displayWatch = object : DisplayManager.DisplayListener {
        override fun onDisplayAdded(displayId: Int) = updateTV()
        override fun onDisplayRemoved(displayId: Int) = updateTV()
        override fun onDisplayChanged(displayId: Int) = updateTV()
    }

    /**
     * Gives the connected TV its own screen, or lets go of one that's gone. Android lists a TV connected as a second
     * screen (Smart View, a cable, or the emulator's simulated display) as a "presentation" display.
     */
    private fun updateTV() {
        // Android only lets an app that's on screen put something on the TV; onStart comes back here
        if (!onScreen) return
        val display = displays.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION).firstOrNull()
        val tv = coordinator.tv
        if (tv != null) {
            // Still the same TV, or one that's already on its way out (its dismiss listener comes back here)
            if (tv.display.displayId != display?.displayId) tv.dismiss()
            return
        }
        display ?: return
        val screen = TVScreen(this, display, base, coordinator)
        screen.setOnDismissListener {
            coordinator.tvDidDisconnect(screen)
            updateTV()
        }
        try {
            screen.show()
        } catch (e: WindowManager.InvalidDisplayException) {
            Log.w(TAG, "The TV went away before its screen could show", e)
            return
        }
        coordinator.tvDidConnect(screen)
    }

    override fun tvConnectionChanged() {
        tvButtons.visibility = if (coordinator.isTVConnected) View.VISIBLE else View.GONE
        watchPauseButton()
    }

    // MARK: - ☰ ⏸️ The TV's buttons on the phone

    /** In the lower left: the game's pages keep the room code in the lower right */
    private fun addTVButtons() {
        remoteButton = roundButton(R.drawable.ic_tv_menu, "TV menu").apply { setOnClickListener { showTVMenu() } }
        pauseButton = roundButton(R.drawable.ic_tv_pause, null).apply {
            visibility = View.GONE
            setOnClickListener { tapPause() }
        }
        val gap = dp(10)
        tvButtons = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            visibility = View.GONE
            addView(remoteButton, LinearLayout.LayoutParams(dp(52), dp(52)).apply { setMargins(gap, gap, 0, gap) })
            addView(pauseButton, LinearLayout.LayoutParams(dp(52), dp(52)).apply { setMargins(gap, gap, 0, gap) })
        }
        frame.addView(tvButtons, FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT, Gravity.BOTTOM or Gravity.START).apply {
            setMargins(dp(2), 0, 0, dp(2))
        })
    }

    /** White icons on round dark glass with a white rim and a shadow, big enough to hit easily */
    private fun roundButton(icon: Int, label: String?) = ImageButton(this).apply {
        setImageResource(icon)
        setBackgroundResource(R.drawable.tv_button_background)
        contentDescription = label
        elevation = dp(6).toFloat()
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    /** The TV's menu right now: the buttons on the TV's screen (which nobody can tap), then a sound check */
    private fun showTVMenu() {
        val tv = coordinator.tv ?: return
        tv.listButtons { buttons ->
            Log.i(TAG, "TV menu: ${buttons.size} buttons on the TV")
            val menu = PopupMenu(this, remoteButton, Gravity.TOP)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) menu.menu.setGroupDividerEnabled(true)
            if (buttons.isEmpty()) {
                menu.menu.add(1, 0, 0, "Nothing to tap on the TV right now").isEnabled = false
            }
            buttons.forEachIndexed { i, button ->
                menu.menu.add(1, i + 1, i, button.label).setOnMenuItemClickListener { tv.tapButton(button.id); true }
            }
            menu.menu.add(2, 1000, 1000, "Sound check").setOnMenuItemClickListener { runSoundCheck(tv); true }
            menu.show()
        }
    }

    /** ⏸️ Shows the pause button whenever the TV's game has one (only while a round is running), saying what it'll do */
    private val pauseWatch = object : Runnable {
        override fun run() {
            coordinator.tv?.pauseState(::showPause)
            main.postDelayed(this, 1000)
        }
    }

    private fun watchPauseButton() {
        main.removeCallbacks(pauseWatch)
        if (coordinator.isTVConnected) main.post(pauseWatch) else showPause("")
    }

    private fun showPause(state: String) {
        if (state == shownPauseState) return
        shownPauseState = state
        pauseButton.setImageResource(if (state.startsWith("Resume")) R.drawable.ic_tv_play else R.drawable.ic_tv_pause)
        pauseButton.contentDescription = state.ifEmpty { null }
        pauseButton.visibility = if (state.isEmpty()) View.GONE else View.VISIBLE
    }

    private fun tapPause() {
        val tv = coordinator.tv ?: return
        tv.tapPause()
        // Show the change straight away, not on the next check
        main.postDelayed({ tv.pauseState(::showPause) }, 300)
    }

    /** Plays a test sound from the TV's page, then shows what happened */
    private fun runSoundCheck(tv: TVScreen) {
        tv.soundCheck { report ->
            val audio = getSystemService(AudioManager::class.java)
            val volume = "${audio.getStreamVolume(AudioManager.STREAM_MUSIC)} of ${audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC)}"
            val message = "You should have heard a beep, then a few seconds of music, on the TV.\n\n$report\nMedia volume: $volume"
            Log.i(TAG, "Sound check: $message")
            if (!isFinishing) AlertDialog.Builder(this).setTitle("Sound check").setMessage(message).setPositiveButton("OK", null).show()
        }
    }

    // MARK: - The phone's pages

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
            url?.let { coordinator.phoneDidShow(it.toUri()) }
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

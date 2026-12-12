package org.gametemple.cast

import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.hardware.display.DisplayManager
import android.media.AudioManager
import android.net.Uri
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
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.net.toUri
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.mediarouter.media.MediaRouteSelector
import androidx.mediarouter.media.MediaRouter
import com.google.android.gms.cast.CastMediaControlIntent
import com.google.android.gms.cast.CastStatusCodes
import com.google.android.gms.cast.framework.CastContext
import com.google.android.gms.cast.framework.CastSession
import com.google.android.gms.cast.framework.CastState
import com.google.android.gms.cast.framework.CastStateListener
import com.google.android.gms.cast.framework.SessionManagerListener
import java.util.concurrent.Executors
import kotlin.math.max

/**
 * 📱 Game Temple, as an Android app. The phone runs the website, and the TV gets its own screen instead of a copy of
 * the phone's: the cast game's TV page goes there, and the phone becomes the host's player controller. The TV is
 * either a second screen (a Samsung phone's Smart View, or a cable) or a Chromecast or Google TV the phone casts to.
 * See CastCoordinator for how a game moves to the TV.
 *
 * The TV's buttons sit at the right end of the site's nav bar, like the website's own cast button. 📺 is the TV
 * itself: it lists the TVs the phone can go to (Chromecasts and Google TVs as they turn up, and Smart View on a
 * Samsung phone), and while one is connected it turns gold and offers Stop casting (or Smart View's own settings).
 * ☰ beside it, while a TV is connected, has the game's controls: the buttons on the TV's screen (Play Again,
 * Home...), Pause, and a sound check. ⏸️ sits beside them whenever the TV's game can be paused.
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

    // The TV's buttons in the nav bar
    private lateinit var navButtons: LinearLayout
    private lateinit var tvButton: ImageButton
    private lateinit var controlsButton: ImageButton
    private lateinit var pauseButton: ImageButton
    /** The room the site's nav buttons leave for them, in dp (-1: not set on this page yet) */
    private var navSpace = -1
    /** How far left of the nav bar's right end the buttons sit, in dp: clear of Samsung's Smart View button */
    private var navShift = 0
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
        // Added last, so it goes first while the "Play on TV" guide is up
        onBackPressedDispatcher.addCallback(this, guideBack)

        showWebView()
        addNavButtons()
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
        startCast()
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
        // Casting carries on without the app: opening it again picks the cast back up
        castContext?.let {
            it.sessionManager.removeSessionManagerListener(castWatch, CastSession::class.java)
            it.removeCastStateListener(castStateWatch)
        }
        castTV?.detach()
        menu.dismiss()
        router.removeCallback(guideRouteWatch)
        main.removeCallbacksAndMessages(null)
        coordinator.stop()
        (coordinator.tv as? TVScreen)?.dismiss()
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
     * screen (Smart View, a cable, or the emulator's simulated display) as a "presentation" display. While the phone
     * casts to a Chromecast, that's the TV, and a second screen waits until casting stops.
     */
    private fun updateTV() {
        // Android only lets an app that's on screen put something on the TV; onStart comes back here
        if (!onScreen) return
        val display = if (castTV != null) null else displays.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION).firstOrNull()
        when (val tv = coordinator.tv) {
            // Still the same TV, or one that's already on its way out (its dismiss listener comes back here)
            is TVScreen -> {
                if (tv.display.displayId != display?.displayId) tv.dismiss()
                return
            }
            null -> {}
            else -> return   // casting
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
        // The TV came on while "Play on TV" was waiting: say so, then let the game move over
        if (coordinator.isTVConnected) connectGuide?.takeIf { !it.isConnected }?.showConnected(::closeConnectGuide)
        // A list of TVs, or the remote of one that's gone, is out of date
        menu.dismiss()
        updateTVButton()
        watchPauseButton()
    }

    // MARK: - 📺 Casting to a Chromecast or Google TV

    private var castContext: CastContext? = null
    /** The Chromecast the phone is casting to (from the moment casting starts, before it has said what it shows) */
    private var castTV: CastTV? = null

    /** Google Cast needs Google Play services: without them (or before they answer) the TV button has no Chromecasts */
    private fun startCast() {
        CastContext.getSharedInstance(this, Executors.newSingleThreadExecutor())
            .addOnSuccessListener(this) { context ->
                castContext = context
                context.addCastStateListener(castStateWatch)
                updateTVButton()
                context.sessionManager.addSessionManagerListener(castWatch, CastSession::class.java)
                // Casting from before the app was last closed (it carries on without the app)
                context.sessionManager.currentCastSession?.takeIf { it.isConnected }?.let(::castStarted)
            }
            .addOnFailureListener(this) { e -> Log.w(TAG, "No Google Cast on this phone", e) }
    }

    /** A Chromecast or Google TV that can run Game Temple turned up, or the last one went */
    private val castStateWatch = CastStateListener { updateTVButton() }

    private val castWatch = object : SessionManagerListener<CastSession> {
        override fun onSessionStarted(session: CastSession, sessionId: String) = castStarted(session)
        override fun onSessionResumed(session: CastSession, wasSuspended: Boolean) = castStarted(session)
        override fun onSessionEnded(session: CastSession, error: Int) = castEnded()
        override fun onSessionStartFailed(session: CastSession, error: Int) {
            Log.w(TAG, "Casting didn't start: ${CastStatusCodes.getStatusCodeString(error)}")
            connectGuide?.showWaiting()
        }
        // A moment offline usually comes straight back (onSessionResumed): the game carries on meanwhile
        override fun onSessionSuspended(session: CastSession, reason: Int) {}
        override fun onSessionStarting(session: CastSession) {}
        override fun onSessionEnding(session: CastSession) {}
        override fun onSessionResuming(session: CastSession, sessionId: String) {}
        override fun onSessionResumeFailed(session: CastSession, error: Int) {}
    }

    /** Casting started (or came back): the Chromecast becomes the TV once it has said what it's showing */
    private fun castStarted(session: CastSession) {
        castTV?.let { old ->
            if (old.session === session) {
                old.listen()
                return
            }
            castEnded()
        }
        val tv = CastTV(session, base)
        castTV = tv
        Log.i(TAG, "Casting to ${tv.name}")
        connectGuide?.showConnecting(tv.name)
        updateTVButton()
        // A second screen makes way for the Chromecast (its game comes across in tvDidConnect)
        updateTV()
        tv.onLeftGame = { coordinator.tvLeftGame(tv) }
        tv.start { showing ->
            if (castTV === tv) coordinator.tvDidConnect(tv, showing)
        }
    }

    private fun castEnded() {
        val tv = castTV ?: return
        castTV = null
        Log.i(TAG, "Stopped casting")
        connectGuide?.showWaiting()
        tv.detach()
        coordinator.tvDidDisconnect(tv)
        updateTVButton()
        // A second screen can take over again
        updateTV()
    }

    // MARK: - 📺 ⏸️ The TV's buttons in the nav bar

    private companion object {
        // The site's nav bar (.gt-nav-inner and .gt-key in cards.css), in web pixels, which are dp in the app
        const val NAV_HEIGHT = 64
        const val NAV_WIDTH = 960
        const val NAV_PADDING = 16
        const val NAV_BUTTON = 38
        const val NAV_GAP = 8
        /**
         * Samsung's floating Smart View button (› and ▶, about 94 wide, 10 in from the edge) sits at the top right,
         * over the nav bar's right end, while Smart View is on. The app can't move it, so its buttons move left of it.
         */
        const val SMART_VIEW_PILL = 100
    }

    private val menu by lazy { NavMenu(this) }
    private val router by lazy { MediaRouter.getInstance(this) }
    /** Chromecasts and Google TVs that can run Game Temple */
    private val castSelector by lazy {
        MediaRouteSelector.Builder().addControlCategory(CastMediaControlIntent.categoryForCast(CastTV.APP_ID)).build()
    }
    /** Samsung's Smart View: its own list of TVs it can mirror the phone to (a Roku, a Samsung TV) */
    private val smartView = Intent().setClassName("com.samsung.android.smartmirroring", "com.samsung.android.smartmirroring.CastingDialog")
    private val hasSmartView by lazy { packageManager.resolveActivity(smartView, 0) != null }
    /** The TV whose game controls are open, to fill in its buttons when it answers */
    private var remoteOpenFor: TV? = null

    /**
     * At the right end of the site's nav bar, where the website has its sign-in key (which the app leaves out), with
     * the site's own buttons (the 🚩 flag) moved left to make room (Site.NAV_SPACE). The same size and look as theirs:
     * ⏸️ ☰ 📺, the last two in the website's order (its ☰ is in its cast button).
     */
    private fun addNavButtons() {
        tvButton = navButton(R.drawable.ic_nav_cast).apply {
            contentDescription = "Play on a TV"
            visibility = View.GONE
            setOnClickListener { tapTVButton() }
        }
        controlsButton = navButton(R.drawable.ic_nav_menu).apply {
            contentDescription = "The game's controls"
            visibility = View.GONE
            setOnClickListener { tapControlsButton() }
        }
        pauseButton = navButton(R.drawable.ic_nav_pause).apply {
            visibility = View.GONE
            setOnClickListener { tapPause() }
        }
        // 📺 keeps the corner, so it doesn't move when the others come and go
        navButtons = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            for (button in listOf(pauseButton, controlsButton, tvButton)) {
                addView(button, LinearLayout.LayoutParams(dp(NAV_BUTTON), dp(NAV_BUTTON)).apply { marginStart = dp(NAV_GAP) })
            }
        }
        frame.addView(navButtons, FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT, Gravity.TOP or Gravity.END).apply {
            topMargin = dp((NAV_HEIGHT - NAV_BUTTON) / 2)
            marginEnd = dp(NAV_PADDING)
        })
        frame.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> placeNavButtons() }
    }

    private fun navButton(icon: Int) = ImageButton(this).apply {
        setImageResource(icon)
        imageTintList = getColorStateList(R.color.nav_button_icon)
        setBackgroundResource(R.drawable.nav_button_background)
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    /**
     * The site's nav bar is at most 960 wide, in the middle of a wider screen (a tablet, or a phone turned sideways),
     * with 16 inside each end: the buttons line up with its right end. While Smart View is on, they stay left of
     * Samsung's floating Smart View button in the screen's top right corner.
     */
    private fun placeNavButtons() {
        val width = (frame.width - frame.paddingLeft - frame.paddingRight) / resources.displayMetrics.density
        val navEnd = max(0, ((width - NAV_WIDTH) / 2).toInt()) + NAV_PADDING
        val end = if (isSmartViewOn) max(navEnd, NAV_PADDING + SMART_VIEW_PILL) else navEnd
        if (end - navEnd != navShift) {
            navShift = end - navEnd
            leaveNavSpace()
        }
        val params = navButtons.layoutParams as FrameLayout.LayoutParams
        if (params.marginEnd == dp(end)) return
        params.marginEnd = dp(end)
        navButtons.post { navButtons.layoutParams = params }
    }

    /**
     * The TV is a second screen on a Samsung phone: Smart View (a cable to a TV would give the same, but Samsung shows
     * its floating button only for Smart View, and Android doesn't say which it is)
     */
    private val isSmartViewOn get() = hasSmartView && coordinator.tv is TVScreen

    /**
     * 📺 shows whenever there's a TV to go to, or one is connected (then it's gold); ☰ while a TV is connected, since
     * the game's controls work the TV
     */
    private fun updateTVButton() {
        val chromecastAround = castContext?.let { it.castState != CastState.NO_DEVICES_AVAILABLE } ?: false
        val show = coordinator.isTVConnected || castTV != null || chromecastAround || hasSmartView
        tvButton.visibility = if (show) View.VISIBLE else View.GONE
        tvButton.isActivated = coordinator.isTVConnected
        tvButton.contentDescription = coordinator.tv?.let { "On ${it.name}" } ?: "Play on a TV"
        controlsButton.visibility = if (coordinator.isTVConnected) View.VISIBLE else View.GONE
        placeNavButtons()
        leaveNavSpace()
    }

    /** Moves the site's own nav buttons left by as much room as these take (and the gap for Smart View's button) */
    private fun leaveNavSpace(always: Boolean = false) {
        val shown = listOf(tvButton, controlsButton, pauseButton).count { it.visibility == View.VISIBLE }
        val space = shown * (NAV_BUTTON + NAV_GAP) + navShift
        if (space == navSpace && !always) return
        navSpace = space
        webView.evaluateJavascript(Site.navSpace(space, shown, crowded = navShift > 0), null)
    }

    private fun tapTVButton() {
        if (menu.isShowing) {
            menu.dismiss()
            return
        }
        val tv = coordinator.tv
        val cast = castTV
        when {
            tv != null -> showConnection(tv)
            // Casting has started, and the Chromecast hasn't said what it's showing yet
            cast != null -> menu.show(tvButton, listOf(
                NavMenu.Title("📺 Connecting to ${cast.name}…"),
                NavMenu.Item("Stop casting") { stopCasting() },
            ))
            else -> showTVList()
        }
    }

    /** The TVs the phone can go to: Chromecasts and Google TVs as they turn up, and Smart View */
    private fun showTVList() {
        // Looks hard for Chromecasts while the list is open
        router.addCallback(castSelector, routeWatch, MediaRouter.CALLBACK_FLAG_PERFORM_ACTIVE_SCAN or MediaRouter.CALLBACK_FLAG_REQUEST_DISCOVERY)
        menu.show(tvButton, tvList()) { router.removeCallback(routeWatch) }
    }

    private val routeWatch = object : MediaRouter.Callback() {
        override fun onRouteAdded(router: MediaRouter, route: MediaRouter.RouteInfo) = menu.update(tvList())
        override fun onRouteRemoved(router: MediaRouter, route: MediaRouter.RouteInfo) = menu.update(tvList())
        override fun onRouteChanged(router: MediaRouter, route: MediaRouter.RouteInfo) = menu.update(tvList())
    }

    /** The Chromecasts and Google TVs found on the Wi-Fi that can run Game Temple */
    private fun chromecasts() = router.routes.filter { !it.isDefault && !it.isBluetooth && it.isEnabled && it.matchesSelector(castSelector) }

    private fun tvList(): List<NavMenu.Row> {
        val rows = mutableListOf<NavMenu.Row>(NavMenu.Title("📺 Play on a TV"))
        if (castContext != null) {
            rows += NavMenu.Heading("Chromecast or Google TV")
            val tvs = chromecasts()
            if (tvs.isEmpty()) rows += NavMenu.Note("Looking for one on this Wi-Fi…")
            // Choosing one starts casting to it (Google Cast takes it from there: castStarted)
            for (route in tvs) rows += NavMenu.Item(route.name) { route.select() }
        }
        if (hasSmartView) {
            rows += NavMenu.Heading("Smart View")
            rows += NavMenu.Item("Roku/Other…") { openSmartView() }
        }
        return rows
    }

    /** 📺 while a TV is connected: which TV, and how to stop */
    private fun showConnection(tv: TV) {
        val rows = mutableListOf<NavMenu.Row>()
        when {
            tv is CastTV -> {
                rows += NavMenu.Title("📺 Casting to ${tv.name}")
                rows += NavMenu.Item("Stop casting") { stopCasting() }
            }
            // Smart View's own panel: its settings (the picture's shape, pausing it) and Disconnect. It's the panel
            // Samsung's floating Smart View button opens, here with the app's other TV settings.
            hasSmartView -> {
                rows += NavMenu.Title("📺 On ${tv.name} with Smart View")
                rows += NavMenu.Item("Smart View settings…") { openSmartView() }
            }
            else -> {
                rows += NavMenu.Title("📺 On ${tv.name}")
                rows += NavMenu.Note("Unplug the TV's cable to stop")
            }
        }
        menu.show(tvButton, rows)
    }

    private fun tapControlsButton() {
        if (menu.isShowing) {
            menu.dismiss()
            return
        }
        coordinator.tv?.let(::showControls)
    }

    /** ☰ The game's controls. Nobody can touch a TV, so its buttons (Play Again, Home...) are tapped from here. */
    private fun showControls(tv: TV) {
        fun rows(buttons: List<RemoteButton>?): List<NavMenu.Row> {
            val rows = mutableListOf<NavMenu.Row>(NavMenu.Title("🎮 The game on ${tv.name}"))
            val pause = shownPauseState.orEmpty()
            if (pause.isNotEmpty()) {
                rows += NavMenu.Item(if (pause.startsWith("Resume")) "▶️ Resume the game" else "⏸️ Pause the game") { tapPause() }
            }
            rows += NavMenu.Heading("The TV's buttons")
            when {
                buttons == null -> rows += NavMenu.Note("Asking the TV…")
                buttons.isEmpty() -> rows += NavMenu.Note("None on the TV right now")
                else -> for (button in buttons) rows += NavMenu.Item(button.label) { tv.tapButton(button.id) }
            }
            rows += NavMenu.Divider
            rows += NavMenu.Item("🔊 Sound check") { runSoundCheck(tv) }
            return rows
        }
        menu.show(controlsButton, rows(null)) { remoteOpenFor = null }
        remoteOpenFor = tv
        tv.listButtons { buttons ->
            Log.i(TAG, "TV menu: ${buttons.size} buttons on the TV")
            if (remoteOpenFor === tv) menu.update(rows(buttons))
        }
    }

    private fun stopCasting() {
        castContext?.sessionManager?.endCurrentSession(true)
    }

    private fun openSmartView() {
        try {
            startActivity(smartView)
        } catch (e: Exception) {
            Log.w(TAG, "Couldn't open Smart View", e)
            Toast.makeText(this, "Open Smart View from the quick panel (swipe down from the top)", Toast.LENGTH_LONG).show()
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

    /** Gold with ▶️ while the game is paused, like the website's */
    private fun showPause(state: String) {
        if (state == shownPauseState) return
        shownPauseState = state
        val paused = state.startsWith("Resume")
        pauseButton.setImageResource(if (paused) R.drawable.ic_nav_play else R.drawable.ic_nav_pause)
        pauseButton.isActivated = paused
        pauseButton.contentDescription = state.ifEmpty { null }
        pauseButton.visibility = if (state.isEmpty()) View.GONE else View.VISIBLE
        leaveNavSpace()
    }

    private fun tapPause() {
        val tv = coordinator.tv ?: return
        tv.tapPause()
        // Show the change straight away, not on the next check
        main.postDelayed({ tv.pauseState(::showPause) }, 300)
    }

    /** Plays a test sound from the TV's page, then shows what happened */
    private fun runSoundCheck(tv: TV) {
        tv.soundCheck { report ->
            // A second screen plays the phone's sound, at the phone's media volume; a Chromecast has its own
            val audio = getSystemService(AudioManager::class.java)
            val volume = if (tv is TVScreen) "\nMedia volume: ${audio.getStreamVolume(AudioManager.STREAM_MUSIC)} of ${audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC)}" else ""
            val message = "You should have heard a beep, then a few seconds of music, on the TV.\n\n$report$volume"
            Log.i(TAG, "Sound check: $message")
            if (!isFinishing) AlertDialog.Builder(this).setTitle("Sound check").setMessage(message).setPositiveButton("OK", null).show()
        }
    }

    // MARK: - 📺 Play on TV

    private var connectGuide: ConnectTVView? = null
    /** The game the guide is for */
    private var guideRoom: String? = null

    /** ◀ Back from the guide leaves the game page too, back to where the game was started */
    private val guideBack = object : OnBackPressedCallback(false) {
        override fun handleOnBackPressed() {
            closeConnectGuide()
            if (webView.canGoBack()) webView.goBack()
        }
    }

    private val guideRouteWatch = object : MediaRouter.Callback() {
        override fun onRouteAdded(router: MediaRouter, route: MediaRouter.RouteInfo) = showGuideChromecasts()
        override fun onRouteRemoved(router: MediaRouter, route: MediaRouter.RouteInfo) = showGuideChromecasts()
        override fun onRouteChanged(router: MediaRouter, route: MediaRouter.RouteInfo) = showGuideChromecasts()
    }

    private fun showGuideChromecasts() {
        connectGuide?.showChromecasts(chromecasts())
    }

    /**
     * A game started with no TV connected: cover the screen with the ways to connect one, and wait. A TV connecting
     * moves the game over by itself (CastCoordinator.tvDidConnect), and the guide says so and goes.
     */
    override fun showConnectGuide(room: String) {
        if (connectGuide != null) return
        menu.dismiss()
        val guide = ConnectTVView(this, hasCast = castContext != null, hasSmartView = hasSmartView)
        // Choosing one starts casting to it (Google Cast takes it from there: castStarted). The Chromecast takes a
        // few seconds to answer, so say so straight away.
        guide.onPickChromecast = { route ->
            guide.showConnecting(route.name)
            route.select()
        }
        guide.onSmartView = ::openSmartView
        guide.onUsePhone = {
            coordinator.playOnPhone(room)
            closeConnectGuide()
        }
        frame.addView(guide, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        connectGuide = guide
        guideRoom = room
        guideBack.isEnabled = true
        castTV?.let { guide.showConnecting(it.name) }
        showGuideChromecasts()
        // Looks hard for Chromecasts while it's up
        router.addCallback(castSelector, guideRouteWatch, MediaRouter.CALLBACK_FLAG_PERFORM_ACTIVE_SCAN or MediaRouter.CALLBACK_FLAG_REQUEST_DISCOVERY)
    }

    private fun closeConnectGuide() {
        val guide = connectGuide ?: return
        connectGuide = null
        guideRoom = null
        guideBack.isEnabled = false
        router.removeCallback(guideRouteWatch)
        frame.removeView(guide)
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

        /** A new page (not the site's own page changes, which keep the room): leave the nav buttons room on it */
        override fun onPageCommitVisible(view: WebView, url: String?) {
            if (view === webView) leaveNavSpace(always = true)
        }

        /** The site changes pages without reloading: this follows its address either way */
        override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
            currentUrl = url
            backAPage.isEnabled = view.canGoBack()
            // The page left the game the guide was for (unless the guide is only saying "Connected!" on its way out)
            val room = url?.let { CastCoordinator.roomCode(it.toUri()) }
            if (connectGuide?.isConnected == false && room != guideRoom) closeConnectGuide()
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

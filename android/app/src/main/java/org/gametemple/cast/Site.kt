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

/** The app's name in Android's log (adb logcat -s GameTemple) */
internal const val TAG = "GameTemple"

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

    /**
     * A web view for either screen. Both share one set of website data (Android gives an app one), so the phone
     * and the TV see the same sign-in.
     */
    @SuppressLint("SetJavaScriptEnabled")
    fun makeWebView(context: Context, base: Uri, isTV: Boolean = false): WebView {
        val webView = WebView(context)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            // The TV can't be tapped, so its narrator and music have to be allowed to start on their own
            mediaPlaybackRequiresUserGesture = false
            userAgentString = "$userAgentString $APP_NAME_FOR_USER_AGENT"
            if (isTV) {
                // Lay the TV's page out by its viewport tag, which TV_VIEWPORT sets to 854 wide
                useWideViewPort = true
                loadWithOverviewMode = true
            }
        }
        webView.setBackgroundColor(Color.TRANSPARENT)   // the colour behind it shows until the page draws
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            val origins = setOf(origin(base))
            WebViewCompat.addDocumentStartJavaScript(webView, SKIP_KEEP_AWAKE_VIDEO, origins)
            // The TV's lobby doesn't need "Cast now to screen!" either: it's already on the TV
            WebViewCompat.addDocumentStartJavaScript(webView, tidy(if (isTV) ".cc-cast-now, .cc-lobby-tip" else ".cc-lobby-tip"), origins)
            if (isTV) WebViewCompat.addDocumentStartJavaScript(webView, TV_VIEWPORT, origins)
            else WebViewCompat.addDocumentStartJavaScript(webView, NAV_SPACE, origins)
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

    /**
     * 🧭 The phone's TV buttons (⏸️ ☰ 📺) sit in the site's nav bar, at its right end (PhoneActivity's nav buttons).
     * This leaves them room there: the site's own nav buttons (the 🚩 flag during a game) move left by as much as
     * PhoneActivity sets --gt-app-nav-space to, which is nothing while it shows no buttons. On a narrow phone with all
     * three and the flag showing, the brand keeps its temple and drops its name, as it does on the website, and on
     * any phone while the buttons make way for Samsung's floating Smart View button.
     */
    private const val NAV_SPACE = """
        (() => {
            const add = () => {
                const style = document.createElement('style');
                style.textContent = '.gt-nav-buttons { margin-right: var(--gt-app-nav-space, 0px); }'
                    + '@media (max-width: 400px) { html[data-gt-app-nav="3"] .gt-nav-inner:has(.gt-nav-buttons > *) .gt-brand-text { display: none; } }'
                    + '@media (max-width: 520px) { html[data-gt-app-nav-crowded] .gt-brand-text { display: none; } }';
                (document.head || document.documentElement).appendChild(style);
            };
            if (document.documentElement) add();
            else document.addEventListener('DOMContentLoaded', add, { once: true });
        })();
    """

    /** Sets the room NAV_SPACE leaves, in web pixels (dp in the app), for this many buttons */
    fun navSpace(px: Int, buttons: Int, crowded: Boolean) = "(() => { const html = document.documentElement; if (!html) return; " +
        "html.style.setProperty('--gt-app-nav-space', '${px}px'); html.dataset.gtAppNav = '$buttons'; " +
        (if (crowded) "html.dataset.gtAppNavCrowded = '1'; " else "delete html.dataset.gtAppNavCrowded; ") + "})()"

    /**
     * 📐 The game's TV screens were made for a phone turned sideways and mirrored to the TV: the page is laid out at
     * the phone's size and blown up to fill the screen. Their text grows with the screen, but only up to a phone-sized
     * limit, so laid out at a TV's own size everything comes out small, lost in big empty cards. So the TV's page is
     * laid out 854 web pixels wide (480 high on a 16:9 TV) and scaled up to fill the screen, like mirroring. The
     * site's own viewport tag says "as wide as the screen", so it's changed as soon as it appears.
     */
    private const val TV_VIEWPORT = """
        (() => {
            const content = 'width=854';
            const fix = () => {
                const metas = document.querySelectorAll('meta[name="viewport"]');
                metas.forEach((meta) => meta.setAttribute('content', content));
                return metas.length > 0;
            };
            const watch = new MutationObserver(() => { if (fix()) watch.disconnect(); });
            watch.observe(document, { childList: true, subtree: true });
            document.addEventListener('DOMContentLoaded', () => {
                watch.disconnect();
                if (!fix()) {
                    const meta = document.createElement('meta');
                    meta.name = 'viewport';
                    meta.content = content;
                    document.head.appendChild(meta);
                }
            });
        })();
    """

    // MARK: The TV remote (run on the TV's page)

    /**
     * The TV's buttons, for the remote on the phone: their labels, in order. Each one is tagged so it can be tapped
     * later. A button's description comes first (an icon button like 🔇 says "Turn the music on"), and the site's
     * nav bar is left out.
     */
    const val LIST_BUTTONS = """
        [...document.querySelectorAll('button')]
            .filter((b) => b.offsetParent !== null && !b.disabled && !b.closest('.gt-nav'))
            .map((b, i) => {
                b.dataset.gtRemote = String(i);
                return { id: String(i), label: (b.getAttribute('aria-label') || b.title || b.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40) };
            })
            .filter((b) => b.label)
    """

    fun tapButton(id: String): String? =
        if (id.all(Char::isDigit)) "document.querySelector('[data-gt-remote=\"$id\"]')?.click()" else null

    /**
     * ⏸️ The TV's pause button (every game's TV has the same one, top right, while a round is running): found by
     * its description, "Pause the game" or "Resume the game"
     */
    private const val FIND_PAUSE_BUTTON = """
        [...document.querySelectorAll('button[aria-label]')]
            .find((b) => /^(Pause|Resume) the game/.test(b.getAttribute('aria-label')) && b.offsetParent !== null && !b.disabled)
    """
    const val PAUSE_STATE = "(() => { const b = $FIND_PAUSE_BUTTON; return b ? b.getAttribute('aria-label') : ''; })()"
    const val TAP_PAUSE = "(() => { const b = $FIND_PAUSE_BUTTON; if (b) b.click(); })()"

    /**
     * A pretend tap on the TV's page: the game switches its audio engine on for any tap (src/chime.js). It's the end
     * of a touch, not the start: the start of one also restarts the page's keep-awake video (useWakeLock.js).
     */
    const val WAKE_SOUND = "document.dispatchEvent(new Event('touchend'))"

    /** The sound check, run on the TV's page. It leaves its result in window.gtSoundCheck (SOUND_CHECK_RESULT reads it). */
    fun soundCheck(musicUrl: String) = """
        (async () => {
            window.gtSoundCheck = null;
            const musicURL = ${org.json.JSONObject.quote(musicUrl)};
            const result = {};
            try {
                result.musicSwitch = localStorage.getItem('gt-music-muted') === '1' ? 'switched OFF' : 'on';
            } catch (e) {
                result.musicSwitch = 'no game showing';
            }
            try {
                const ctx = new AudioContext();
                if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
                const tone = ctx.createOscillator();
                const gain = ctx.createGain();
                gain.gain.value = 0.3;
                tone.frequency.value = 660;
                tone.connect(gain);
                gain.connect(ctx.destination);
                tone.start();
                tone.stop(ctx.currentTime + 1);
                result.beep = ctx.state === 'running' ? 'played' : 'not allowed (' + ctx.state + ')';
            } catch (e) {
                result.beep = 'error: ' + e.message;
            }
            await new Promise((r) => setTimeout(r, 1300));
            try {
                const music = new Audio(musicURL);
                music.volume = 0.7;
                await music.play();
                setTimeout(() => music.pause(), 4000);
                result.music = 'played';
            } catch (e) {
                result.music = 'not allowed (' + e.name + ')';
            }
            window.gtSoundCheck = JSON.stringify(result);
        })();
    """

    const val SOUND_CHECK_RESULT = "window.gtSoundCheck"
}

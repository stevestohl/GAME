package org.gametemple.cast

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.mediarouter.media.MediaRouter
import kotlin.math.min

/**
 * 📺 "Play on TV", like the iPhone app's ConnectTVViewController: shown when a game starts and no TV is connected.
 * Someone using the app wants the game on their TV, so this fills the screen with the ways to get it there and waits:
 * the Chromecasts and Google TVs on the Wi-Fi, listed as they turn up (one tap casts), and "Roku/Other…", which opens
 * Smart View on a Samsung phone. The moment the TV connects, it says so and gets out of the way, and the game moves
 * over by itself. People without a TV can keep playing the website's way, on this phone.
 *
 * It covers the whole screen on purpose: behind it, the game's TV page asks for the phone to be turned sideways
 * (the website's way of playing, mirroring the phone), and seeing both at once was confusing.
 */
class ConnectTVView(context: Context, hasCast: Boolean, hasSmartView: Boolean) : FrameLayout(context) {
    var onPickChromecast: ((MediaRouter.RouteInfo) -> Unit)? = null
    var onSmartView: (() -> Unit)? = null
    var onUsePhone: (() -> Unit)? = null

    /** Connected: it's only saying so, on its way out */
    var isConnected = false
        private set

    private val column = LinearLayout(context)
    private val chromecasts = LinearLayout(context)
    private val spinner = ProgressBar(context)
    private val status = text("Waiting for your TV…", 17f, Color.WHITE, bold = true)
    private val usePhone = text("No TV? Show the game on this phone", 16f, Color.WHITE, bold = true)

    init {
        setBackgroundColor(context.getColor(R.color.navy))
        // Nothing underneath can be tapped through it
        isClickable = true

        column.orientation = LinearLayout.VERTICAL
        column.setPadding(0, dp(24), 0, dp(16))
        column.addView(text("📺 Play on TV", 30f, Color.WHITE, bold = true))
        column.addView(text("Put the game on your TV. It goes on the big screen, and your phone stays your controller.", 16f, SOFT_BLUE),
            spaced(8))

        if (hasCast) {
            column.addView(heading("Chromecast or Google TV"), spaced(28))
            chromecasts.orientation = LinearLayout.VERTICAL
            column.addView(chromecasts, spaced(10))
            column.addView(text("Works with Chromecast, Google TV, and TVs with Chromecast built in.", 13f, SOFT_BLUE), spaced(8))
            showChromecasts(emptyList())
        }
        if (hasSmartView) {
            column.addView(heading("Roku/Other"), spaced(28))
            column.addView(choice("Roku/Other…") { onSmartView?.invoke() }, spaced(10))
            column.addView(text("Opens Smart View. Pick your TV in its list, and the game moves over by itself. " +
                "Works with Roku and TVs that accept screen mirroring.", 13f, SOFT_BLUE), spaced(8))
        }

        spinner.isIndeterminate = true
        spinner.indeterminateTintList = ColorStateList.valueOf(Color.WHITE)
        val waiting = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            addView(spinner, LinearLayout.LayoutParams(dp(22), dp(22)))
            addView(status, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(10) })
        }
        column.addView(waiting, spaced(30))

        // Scrolls on small phones and with big text; the way out stays at the bottom
        val scroll = ScrollView(context).apply {
            isFillViewport = true
            addView(FrameLayout(context).apply {
                addView(column, LayoutParams(WRAP_CONTENT, WRAP_CONTENT, Gravity.CENTER_HORIZONTAL))
            })
        }
        usePhone.apply {
            gravity = Gravity.CENTER
            setPadding(dp(20), dp(12), dp(20), dp(12))
            background = RippleDrawable(ColorStateList.valueOf(Color.parseColor("#40FFFFFF")),
                GradientDrawable().apply { setColor(Color.parseColor("#26FFFFFF")); cornerRadius = dp(24).toFloat() }, null)
            isClickable = true
            setOnClickListener { onUsePhone?.invoke() }
        }
        addView(LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            addView(scroll, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
            addView(usePhone, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                setMargins(dp(16), dp(8), dp(16), dp(12))
            })
        }, LayoutParams(MATCH_PARENT, MATCH_PARENT))
    }

    /** As wide as the screen on a phone, less a margin; on a tablet (or sideways) a column down the middle */
    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        val width = min(w - dp(48), dp(560))
        // A change of size during layout only takes effect at the next one
        if (column.layoutParams.width != width) post { column.layoutParams = column.layoutParams.apply { this.width = width } }
    }

    /** The Chromecasts and Google TVs found so far, one button each */
    fun showChromecasts(routes: List<MediaRouter.RouteInfo>) {
        chromecasts.removeAllViews()
        if (routes.isEmpty()) {
            chromecasts.addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                addView(ProgressBar(context).apply {
                    isIndeterminate = true
                    indeterminateTintList = ColorStateList.valueOf(Color.parseColor(SOFT_BLUE_HEX))
                }, LinearLayout.LayoutParams(dp(18), dp(18)))
                addView(text("Looking for one on this Wi-Fi…", 15f, SOFT_BLUE),
                    LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginStart = dp(10) })
            })
            return
        }
        routes.forEachIndexed { i, route ->
            chromecasts.addView(choice("📺  ${route.name}") { onPickChromecast?.invoke(route) },
                LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { if (i > 0) topMargin = dp(8) })
        }
    }

    /** Casting is starting: the TV takes a few seconds to open the game */
    fun showConnecting(name: String) {
        if (!isConnected) status.text = "Connecting to $name…"
    }

    fun showWaiting() {
        if (!isConnected) status.text = "Waiting for your TV…"
    }

    /** The TV is on: say so for a moment, then close */
    fun showConnected(then: () -> Unit) {
        isConnected = true
        spinner.visibility = View.GONE
        status.text = "✅ Connected! Starting on your TV…"
        usePhone.visibility = View.INVISIBLE
        postDelayed(then, 900)
    }

    // MARK: Parts

    private companion object {
        /** The site's light blue (gt-blue-200 in cards.css): the softer words */
        const val SOFT_BLUE_HEX = "#B9C7F6"
        val SOFT_BLUE = Color.parseColor(SOFT_BLUE_HEX)
    }

    /** A big white button, like a choice on the website's cards */
    private fun choice(words: String, tap: () -> Unit) = text(words, 17f, Color.parseColor("#22348F"), bold = true).apply {
        minHeight = dp(52)
        gravity = Gravity.CENTER_VERTICAL
        setPadding(dp(16), dp(10), dp(16), dp(10))
        background = RippleDrawable(ColorStateList.valueOf(Color.parseColor("#DDE3FA")),
            GradientDrawable().apply { setColor(Color.WHITE); cornerRadius = dp(14).toFloat() }, null)
        isClickable = true
        setOnClickListener { tap() }
    }

    private fun heading(words: String) = text(words.uppercase(), 12f, Color.parseColor("#93A7F0"), bold = true).apply {
        letterSpacing = 0.08f
    }

    private fun text(words: String, size: Float, color: Int, bold: Boolean = false) = TextView(context).apply {
        text = words
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        setTextColor(color)
        if (bold) typeface = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) Typeface.create(Typeface.DEFAULT, 700, false) else Typeface.DEFAULT_BOLD
    }

    private fun spaced(top: Int) = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(top) }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}

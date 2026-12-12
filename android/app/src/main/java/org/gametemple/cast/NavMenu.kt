package org.gametemple.cast

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.LinearLayout
import android.widget.PopupWindow
import android.widget.ScrollView
import android.widget.TextView
import kotlin.math.min

/**
 * 🧭 A menu under one of the nav bar's buttons, drawn like the website's own (.gt-key-menu in cards.css): a white card
 * with rounded corners, navy-blue items, and small grey headings. The TV button's list of TVs and its TV remote.
 * Its rows can change while it's open (a TV turns up, the TV answers with its buttons).
 */
class NavMenu(private val context: Context) {
    sealed interface Row
    /** At the top, over a line: what the menu is about */
    data class Title(val text: String) : Row
    /** Small grey capitals over a group of items */
    data class Heading(val text: String) : Row
    /** Grey words that can't be tapped */
    data class Note(val text: String) : Row
    data class Item(val text: String, val action: () -> Unit) : Row
    data object Divider : Row

    private var popup: PopupWindow? = null
    private var list: LinearLayout? = null

    val isShowing: Boolean get() = popup?.isShowing == true

    /** Opens under the button, right edges lined up */
    fun show(anchor: View, rows: List<Row>, onDismiss: () -> Unit = {}) {
        dismiss()
        val list = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(6), dp(6), dp(6), dp(6))
        }
        this.list = list
        fill(rows)
        val card = ScrollView(context).apply {
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = dp(12).toFloat()
            }
            clipToOutline = true
            addView(list)
        }
        val screen = context.resources.displayMetrics.widthPixels
        popup = PopupWindow(card, min(dp(260), screen - dp(32)), WRAP_CONTENT, true).apply {
            elevation = dp(10).toFloat()
            // Without a background of its own, a PopupWindow won't close from a tap outside it
            setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
            isOutsideTouchable = true
            setOnDismissListener {
                popup = null
                this@NavMenu.list = null
                onDismiss()
            }
            showAsDropDown(anchor, 0, dp(8), Gravity.END)
        }
    }

    fun update(rows: List<Row>) {
        if (isShowing) fill(rows)
    }

    fun dismiss() {
        popup?.dismiss()
    }

    private fun fill(rows: List<Row>) {
        val list = list ?: return
        list.removeAllViews()
        for (row in rows) {
            when (row) {
                is Title -> list.addView(text(row.text, 12f, "#666666").apply {
                    setPadding(dp(10), dp(4), dp(10), dp(6))
                })
                is Heading -> list.addView(text(row.text.uppercase(), 11f, "#8A8FA3", bold = true).apply {
                    letterSpacing = 0.06f
                    setPadding(dp(10), dp(8), dp(10), dp(2))
                })
                is Note -> list.addView(text(row.text, 13f, "#555555").apply {
                    setPadding(dp(10), dp(4), dp(10), dp(6))
                })
                is Item -> list.addView(text(row.text, 16f, "#22348F", bold = true).apply {
                    minHeight = dp(40)
                    gravity = Gravity.CENTER_VERTICAL
                    setPadding(dp(10), dp(6), dp(10), dp(6))
                    background = RippleDrawable(
                        ColorStateList.valueOf(Color.parseColor("#EEF1FB")),
                        null,
                        GradientDrawable().apply { setColor(Color.WHITE); cornerRadius = dp(8).toFloat() },
                    )
                    isClickable = true
                    setOnClickListener {
                        dismiss()
                        row.action()
                    }
                }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
                Divider -> list.addView(View(context).apply { setBackgroundColor(Color.parseColor("#EEEEEE")) },
                    LinearLayout.LayoutParams(MATCH_PARENT, dp(1)).apply { setMargins(0, dp(4), 0, dp(4)) })
            }
            // The title has a line under it, like the website's
            if (row is Title) {
                list.addView(View(context).apply { setBackgroundColor(Color.parseColor("#EEEEEE")) },
                    LinearLayout.LayoutParams(MATCH_PARENT, dp(1)).apply { setMargins(0, 0, 0, dp(4)) })
            }
        }
    }

    private fun text(words: String, size: Float, color: String, bold: Boolean = false) = TextView(context).apply {
        text = words
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        setTextColor(Color.parseColor(color))
        if (bold) typeface = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) Typeface.create(Typeface.DEFAULT, 600, false) else Typeface.DEFAULT_BOLD
    }

    private fun dp(value: Int) = (value * context.resources.displayMetrics.density).toInt()
}

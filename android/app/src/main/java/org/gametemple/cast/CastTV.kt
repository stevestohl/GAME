package org.gametemple.cast

import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.core.net.toUri
import com.google.android.gms.cast.Cast
import com.google.android.gms.cast.framework.CastSession
import org.json.JSONObject

/**
 * 📺 A Chromecast or Google TV the phone is casting to. The TV runs Game Temple's receiver page
 * (public/cast/receiver.html), which shows the game's TV page itself, so the picture is the TV's own and as sharp as
 * the TV, not a video of the phone's screen. This side sends it what to show and the remote's taps, over the same
 * channel and messages the website uses (src/cast/castSender.js; receiver.html lists them). The phone can go to
 * sleep, or the app close, and the game carries on on the TV: opening the app again picks the cast back up.
 */
class CastTV(val session: CastSession, private val base: Uri) : TV {
    companion object {
        /** The Cast app "Game Temple" in the Google Cast SDK Developer Console */
        const val APP_ID = "4EC063B0"
        const val NAMESPACE = "urn:x-cast:org.gametemple.cast"
    }

    override val name: String get() = session.castDevice?.friendlyName ?: "the TV"

    /** The TV left the game by itself (the host tapped Home on it, say): it's waiting for the next one */
    var onLeftGame: (() -> Unit)? = null

    private val main = Handler(Looper.getMainLooper())
    /** The TV's ⏸️ button, as it last said: "Pause the game", "Resume the game", or "" */
    private var pause = ""
    /** Whether the TV last said it's showing a cast game's TV page */
    private var inGame = false
    /** Answers this phone is waiting for, by their type */
    private val waitingFor = mutableMapOf<String, MutableList<(JSONObject?) -> Unit>>()

    private val received = Cast.MessageReceivedCallback { _, _, text -> receive(text) }

    init {
        listen()
    }

    /** Asks the TV what it's showing, then says which game page that is (null between games) */
    fun start(ready: (gamePage: String?) -> Unit) {
        ask(JSONObject().put("type", "status"), "status", 2500) { status -> ready(gamePage(status)) }
    }

    /** After a moment offline the session comes back, and its message channel needs setting up again */
    fun listen() {
        try {
            session.setMessageReceivedCallbacks(NAMESPACE, received)
        } catch (e: Exception) {
            Log.w(TAG, "Couldn't listen to the TV", e)
        }
    }

    /** Casting stopped: no more messages, and nothing left to wait for */
    fun detach() {
        main.removeCallbacksAndMessages(null)
        try {
            session.removeMessageReceivedCallbacks(NAMESPACE)
        } catch (_: Exception) { /* already gone */ }
        val waiting = waitingFor.values.flatten()
        waitingFor.clear()
        waiting.forEach { it(null) }
    }

    // MARK: TV

    override fun show(url: String) {
        // The receiver takes a page of its own site: "/couchcast?room=CABC&role=caster"
        val uri = url.toUri()
        val path = (uri.encodedPath ?: "/") + (uri.encodedQuery?.let { "?$it" } ?: "")
        send(JSONObject().put("type", "show").put("path", path))
    }

    override fun showWaiting() = send(JSONObject().put("type", "waiting"))

    override fun listButtons(done: (List<RemoteButton>) -> Unit) {
        ask(JSONObject().put("type", "listButtons"), "buttons", 4000) { answer ->
            val rows = answer?.optJSONArray("buttons")
            done((0 until (rows?.length() ?: 0)).mapNotNull { i ->
                val row = rows?.optJSONObject(i) ?: return@mapNotNull null
                RemoteButton(row.optString("id"), row.optString("label")).takeIf { it.id.isNotEmpty() && it.label.isNotEmpty() }
            })
        }
    }

    override fun tapButton(id: String) = send(JSONObject().put("type", "tap").put("id", id))

    /** The TV tells the phone whenever its ⏸️ button comes, goes or changes, so there's nothing to ask */
    override fun pauseState(done: (String) -> Unit) = done(pause)

    /** The TV answers with its new pause state, which receive() keeps */
    override fun tapPause() = send(JSONObject().put("type", "tapPause"))

    override fun soundCheck(done: (String) -> Unit) {
        ask(JSONObject().put("type", "soundCheck"), "soundCheck", 12000) { answer ->
            val result = answer?.optJSONObject("result")
            fun text(key: String) = result?.optString(key)?.takeIf { it.isNotEmpty() } ?: "didn't run"
            done("Beep: ${text("beep")}\nMusic file: ${text("music")}\nThe TV's music button: ${text("musicSwitch")}")
        }
    }

    // MARK: Messages

    private fun send(message: JSONObject) {
        try {
            session.sendMessage(NAMESPACE, message.toString()).setResultCallback { status ->
                if (!status.isSuccess) Log.w(TAG, "The TV didn't get ${message.optString("type")}: ${status.statusCode}")
            }
        } catch (e: Exception) {
            Log.w(TAG, "Couldn't send ${message.optString("type")} to the TV", e)
        }
    }

    /** Sends a message, then hands over the TV's answer of the given type (null if none comes in time) */
    private fun ask(message: JSONObject, answerType: String, wait: Long, done: (JSONObject?) -> Unit) {
        var finished = false
        lateinit var waiter: (JSONObject?) -> Unit
        val timeout = Runnable {
            waitingFor[answerType]?.remove(waiter)
            waiter(null)
        }
        waiter = { answer ->
            if (!finished) {
                finished = true
                main.removeCallbacks(timeout)
                done(answer)
            }
        }
        waitingFor.getOrPut(answerType) { mutableListOf() }.add(waiter)
        main.postDelayed(timeout, wait)
        send(message)
    }

    private fun receive(text: String) {
        val message = runCatching { JSONObject(text) }.getOrNull() ?: return
        val type = message.optString("type")
        when (type) {
            "status" -> {
                if (message.has("pause") && !message.isNull("pause")) pause = message.optString("pause")
                when (message.optString("showing")) {
                    "game" -> inGame = gamePage(message) != null
                    "waiting" -> {
                        val was = inGame
                        inGame = false
                        if (was) onLeftGame?.invoke()
                    }
                    // 'offline': the TV can't reach the site and keeps trying, still on the same game
                }
            }
            "pauseState" -> pause = if (message.isNull("state")) "" else message.optString("state")
        }
        waitingFor.remove(type)?.forEach { it(message) }
    }

    /** The game page in a status message, as a full address like the phone's (null when it isn't a game's TV page) */
    private fun gamePage(status: JSONObject?): String? {
        if (status?.optString("showing") != "game" || status.isNull("page")) return null
        val page = status.optString("page").takeIf { it.startsWith("/") } ?: return null
        return Site.page(base, page).takeIf { CastCoordinator.roomCode(it.toUri()) != null }
    }
}

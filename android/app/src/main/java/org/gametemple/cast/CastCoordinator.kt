package org.gametemple.cast

import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.core.net.toUri

/** What the coordinator needs from the phone's screen (PhoneActivity) */
interface PhoneScreen {
    /** The page the phone shows now */
    val currentUrl: String?
    fun load(url: String)
    /** A TV came or went: the phone shows or hides its TV buttons */
    fun tvConnectionChanged()
    /** A game started with no TV connected: show how to connect one, and wait */
    fun showConnectGuide(room: String)
}

/**
 * 🔀 Decides what each screen shows, like the iPhone app's CastCoordinator.swift. The website needs no changes:
 * starting a cast game sends the phone to the game's TV page (for example /couchcast?room=CABC&role=caster). If a
 * TV is connected, that page goes to the TV instead, and the phone opens the join page for the same room, so the
 * host plays from the phone. The TV page rejoins the room as its TV, the same way it does after a refresh.
 * The TV is either a second screen (TVScreen) or a Chromecast or Google TV (CastTV): it works the same way for both.
 */
class CastCoordinator(private val base: Uri, private val phone: PhoneScreen) {
    companion object {
        /** The cast games' TV pages */
        private val TV_PATHS = setOf(
            "/couchcast", "/triviacast", "/listcast", "/mixup", "/town",
            "/spades", "/wordweave", "/dicecast", "/hotmic", "/fakeout", "/newsquiz",
        )

        /** A cast game's TV page: its room code, or null for any other page */
        fun roomCode(url: Uri): String? {
            if (url.path !in TV_PATHS || !url.isHierarchical) return null
            if (url.getQueryParameter("role") != "caster") return null
            return url.getQueryParameter("room")?.takeIf { it.isNotEmpty() }
        }
    }

    var tv: TV? = null
        private set
    val isTVConnected: Boolean get() = tv != null

    /** The game page on the TV (null between games) */
    private var tvUrl: String? = null
    private val main = Handler(Looper.getMainLooper())
    /** A game whose TV just went away comes back to the phone after a moment, unless a TV comes straight back */
    private var handBack: Runnable? = null
    private var stopped = false

    // MARK: The phone

    /** The room whose "Play on TV" guide was turned down, so it doesn't keep coming back for that game */
    private var playingOnPhone: String? = null

    /**
     * The phone went to a new page (the website changes pages without reloading, so this follows the address).
     * A game just started: it goes to the TV, or with no TV yet, the phone shows how to connect one.
     */
    fun phoneDidShow(url: Uri) {
        val room = roomCode(url) ?: return
        when {
            isTVConnected -> moveToTV(url.toString(), room)
            room != playingOnPhone -> phone.showConnectGuide(room)
        }
    }

    /** "No TV? Show the game on this phone": the website's way, with this phone held up (or mirrored) as the screen */
    fun playOnPhone(room: String) {
        playingOnPhone = room
    }

    // MARK: The TV

    /** showing: the game a Chromecast is already showing (the app was opened again while it was casting) */
    fun tvDidConnect(tv: TV, showing: String? = null) {
        Log.i(TAG, "TV connected")
        handBack?.let(main::removeCallbacks)
        handBack = null
        this.tv = tv
        phone.tvConnectionChanged()
        val url = tvUrl
        val phoneRoom = phone.currentUrl?.let { roomCode(it.toUri()) }
        when {
            // The TV's screen was swapped for a new one: the game carries on there
            url != null -> tv.show(url)
            // A game already showing on the phone moves over now
            phoneRoom != null -> moveToTV(phone.currentUrl!!, phoneRoom)
            // The Chromecast carried on with its game while the app was closed: it stays there, and a phone that's
            // only on Home goes back to it as a player
            showing != null -> {
                tvUrl = showing
                val path = phone.currentUrl?.toUri()?.path
                val room = roomCode(showing.toUri())
                if (room != null && (path == null || path == "/" || path == "/home")) phone.load(joinPage(room))
            }
            else -> tv.showWaiting()
        }
    }

    fun tvDidDisconnect(tv: TV) {
        if (tv !== this.tv) return   // an old screen that was already swapped for a new one
        Log.i(TAG, "TV disconnected")
        this.tv = null
        if (stopped) return
        phone.tvConnectionChanged()
        val url = tvUrl ?: return
        // The game comes back to the phone, so it can be mirrored the old way
        val work = Runnable {
            if (this.tv != null) return@Runnable
            handBack = null
            tvUrl = null
            phone.load(url)
        }
        handBack = work
        main.postDelayed(work, 1500)
    }

    /** The TV went to a new page: once it leaves the game (the host tapped Home), it waits for the next one */
    fun tvDidShow(url: Uri) {
        if (tvUrl == null || roomCode(url) != null) return
        tvUrl = null
        tv?.showWaiting()
    }

    /** A Chromecast left the game by itself and is already waiting for the next one (its page does that) */
    fun tvLeftGame(tv: TV) {
        if (tv === this.tv) tvUrl = null
    }

    /** The phone's screen is closing: nothing more to hand back */
    fun stop() {
        stopped = true
        handBack?.let(main::removeCallbacks)
        handBack = null
    }

    private fun moveToTV(url: String, room: String) {
        Log.i(TAG, "Room $room moves to the TV")
        tvUrl = url
        tv?.show(url)
        phone.load(joinPage(room))
    }

    private fun joinPage(room: String) = Site.page(base, "join?room=${Uri.encode(room)}")
}

package org.gametemple.cast

/** One of the buttons on the TV's screen, for the phone's TV remote */
data class RemoteButton(val id: String, val label: String)

/**
 * 📺 A TV the game can go to: a second screen (TVScreen, over Smart View or a cable) or a Chromecast or Google TV
 * (CastTV). CastCoordinator decides what it shows, and the phone's ☰ and ⏸️ buttons work it the same way either way.
 */
interface TV {
    /** The TV's name, as its owner knows it: "Bedroom TV", "Roku Streaming S-554" */
    val name: String

    /** A page of the site, like a cast game's TV page */
    fun show(url: String)

    /** The "start a game on your phone" card, between games */
    fun showWaiting()

    /** The buttons on the TV's screen now (Play Again, Home...), which nobody can tap on a TV */
    fun listButtons(done: (List<RemoteButton>) -> Unit)

    fun tapButton(id: String)

    /** ⏸️ "Pause the game", "Resume the game", or "" when the TV's game has neither right now */
    fun pauseState(done: (String) -> Unit)

    fun tapPause()

    /** 🔊 Plays a beep, then a few seconds of lobby music, on the TV, and reports whether each was allowed */
    fun soundCheck(done: (String) -> Unit)
}

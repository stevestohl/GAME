import Foundation

/// One of the buttons on the TV's screen (Play Again, Home...), for the phone's TV menu
struct RemoteButton {
    let id: String
    let label: String
}

/**
 * 📺 A TV the game can go to: the TV's own screen over AirPlay or a cable (TVViewController), or a Chromecast or
 * Google TV (CastTV). CastCoordinator decides what it shows, and the phone's ☰ and ⏸️ buttons work it the same way
 * either way. The Android app has the same (TV.kt).
 */
protocol TV: AnyObject {
    /// The TV's name, as its owner knows it ("Living Room TV"), or just "your TV"
    var name: String { get }

    /// A page of the site, like a cast game's TV page
    func show(_ url: URL)

    /// The "start a game on your phone" card, between games
    func showWaiting()

    /// The buttons on the TV's screen now, which nobody can tap on a TV
    func listButtons(_ done: @escaping ([RemoteButton]) -> Void)

    func tapButton(id: String)

    /// ⏸️ "Pause the game", "Resume the game", or "" when the TV's game has neither right now
    func pauseState(_ done: @escaping (String) -> Void)

    func tapPause()

    /// 🔊 Plays a beep, then a few seconds of lobby music, on the TV, and reports whether each was allowed
    func soundCheck(_ done: @escaping (String) -> Void)
}

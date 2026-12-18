import Foundation
import os

let castLog = Logger(subsystem: "org.gametemple.cast", category: "cast")

/// 🩺 A line for the cast log. Debug builds also keep it in Documents/cast-log.txt, to copy off a test phone:
/// xcrun devicectl device copy from --device <phone> --domain-type appDataContainer --domain-identifier org.gametemple.cast
///   --source Documents/cast-log.txt --destination cast-log.txt
func castNote(_ message: String) {
    castLog.notice("\(message, privacy: .public)")
    #if DEBUG
    guard let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
    let file = folder.appendingPathComponent("cast-log.txt")
    let line = Data("\(Date().formatted(.iso8601.time(includingFractionalSeconds: true))) \(message)\n".utf8)
    if let handle = try? FileHandle(forWritingTo: file) {
        handle.seekToEndOfFile()
        handle.write(line)
        try? handle.close()
    } else {
        try? line.write(to: file)
    }
    #endif
}

/**
 * 🔀 Decides what each screen shows. The website needs no changes: starting a cast game sends the phone to
 * the game's TV page (for example /couchcast?room=CABC&role=caster). If a TV is connected, that page goes to
 * the TV instead, and the phone opens the join page for the same room, so the host plays from the phone.
 * The TV page rejoins the room as its TV, the same way it does after a refresh.
 * The TV is either the TV's own screen over AirPlay or a cable (TVViewController) or a Chromecast or Google TV
 * (CastTV), and works the same way for both. While casting to a Chromecast, an AirPlay screen just waits.
 */
final class CastCoordinator {
    static let shared = CastCoordinator()

    // The cast games' TV pages
    private let tvPaths: Set<String> = ["/couchcast", "/triviacast", "/listcast", "/mixup", "/town", "/spades", "/wordweave", "/dicecast", "/hotmic", "/fakeout", "/newsquiz"]

    /// The phone's screen. An iPad can have more than one window of the app open: then it's the window that last
    /// started a game (or the one in front, if that one has gone), and only it shows the TV's buttons.
    weak var phone: PhoneViewController? {
        didSet {
            guard phone !== oldValue else { return }
            oldValue?.tvConnectionChanged()
            phone?.tvConnectionChanged()
        }
    }
    /// The TV the game goes to: a Chromecast while casting to one, otherwise the TV's own screen
    var tv: TV? { castTV ?? screen }
    /// The TV's own screen, over AirPlay (Screen Mirroring) or a cable
    private weak var screen: TVViewController?
    /// The Chromecast or Google TV being cast to, once it has said what it's showing (CastTV.swift)
    private var castTV: CastTV?
    private(set) var tvURL: URL?

    /// The site the app runs. A launch argument can point it somewhere else for testing: -GTBaseURL http://localhost:5005
    let baseURL: URL = {
        let value = UserDefaults.standard.string(forKey: "GTBaseURL")
            ?? Bundle.main.object(forInfoDictionaryKey: "GTBaseURL") as? String
            ?? "https://game-temple.org"
        return URL(string: value)!
    }()

    var isTVConnected: Bool { tv != nil }

    /// A cast game's TV page: its room code, or nil for any other page
    func roomCode(ofTVPage url: URL) -> String? {
        guard tvPaths.contains(url.path),
              let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems,
              items.first(where: { $0.name == "role" })?.value == "caster",
              let room = items.first(where: { $0.name == "room" })?.value, !room.isEmpty
        else { return nil }
        return room
    }

    // MARK: - The phone

    /// The room whose "Play on TV" guide was turned down, so it doesn't keep coming back for that game
    private var playingOnPhone: String?

    /// The phone went to a new page (the website changes pages without reloading, so this follows the address).
    /// A game just started: it goes to the TV, or with no TV yet, the phone shows how to connect one.
    func phoneDidShow(_ url: URL, on screen: PhoneViewController) {
        guard let room = roomCode(ofTVPage: url) else { return }
        phone = screen   // on an iPad with two windows open, the one that started the game
        if isTVConnected {
            moveToTV(url, room: room)
        } else if room != playingOnPhone {
            phone?.showConnectGuide(room: room)
        }
    }

    /// "No TV? Show the game on this phone": the old way, with this phone mirrored or held up as the screen
    func playOnPhone(room: String) {
        playingOnPhone = room
    }

    // MARK: - The TV's own screen (AirPlay or a cable)

    /// A game whose TV just went away comes back to the phone after a moment, unless a TV comes straight back
    private var handBack: DispatchWorkItem?

    func screenDidConnect(_ screen: TVViewController) {
        castNote("TV screen connected")
        self.screen = screen
        UserDefaults.standard.set("airplay", forKey: Self.lastTVKey)
        guard castTV == nil else {
            // The game is on a Chromecast: this screen waits, in case casting stops
            castNote("Casting to a Chromecast: the TV screen waits")
            screen.showWaiting()
            return
        }
        tvCameOn(screen)
    }

    func screenDidDisconnect(_ screen: TVViewController) {
        guard screen === self.screen else { return }   // an old screen that was already swapped for a new one
        castNote("TV screen disconnected")
        self.screen = nil
        if castTV == nil { tvWentAway() }
    }

    /// The TV's screen went to a new page: once it leaves the game (the host tapped Home), it waits for the next one
    func screenDidShow(_ url: URL, on screen: TVViewController) {
        guard screen === tv, tvURL != nil, roomCode(ofTVPage: url) == nil else { return }
        tvURL = nil
        screen.showWaiting()
    }

    // MARK: - A Chromecast or Google TV (CastTV.swift)

    /// Which way the TV last connected ("chromecast" or "airplay"): the Play on TV screen shows that way first
    static let lastTVKey = "GTLastTV"

    /// Picked in Play on TV: the Chromecast takes a few seconds to open the game
    func castIsStarting(_ name: String) {
        phone?.castIsStarting(name)
    }

    func castDidNotStart() {
        phone?.castDidNotStart()
    }

    /// Casting started, and the Chromecast has said what it's showing: it becomes the TV.
    /// showing: the game it's already showing (the app was opened again while it was casting)
    func castDidConnect(_ cast: CastTV, showing: URL?) {
        castNote("Casting to \(cast.name)")
        let wasOnScreen = castTV == nil ? screen : nil
        castTV = cast
        UserDefaults.standard.set("chromecast", forKey: Self.lastTVKey)
        // The game moves over from the TV's own screen, which waits
        wasOnScreen?.showWaiting()
        tvCameOn(cast, showing: showing)
    }

    func castDidEnd(_ cast: CastTV) {
        guard cast === castTV else {
            // It never got as far as showing anything
            phone?.castDidNotStart()
            return
        }
        castNote("Stopped casting")
        castTV = nil
        if let screen {
            // AirPlay is still on: the game goes back to the TV's own screen
            tvCameOn(screen)
        } else {
            tvWentAway()
        }
    }

    /// The Chromecast left the game by itself and is already waiting for the next one (its page does that)
    func castLeftGame(_ cast: CastTV) {
        if cast === castTV { tvURL = nil }
    }

    // MARK: - Either TV

    private func tvCameOn(_ tv: TV, showing: URL? = nil) {
        handBack?.cancel()
        handBack = nil
        phone?.tvConnectionChanged()
        if let url = tvURL {
            // iOS 27 swaps a just-connected TV's screen for a fresh one a split second later: the game carries on there.
            // (Or it moves between the TV's own screen and a Chromecast.)
            tv.show(url)
        } else if let url = phone?.currentURL, let room = roomCode(ofTVPage: url) {
            // A game already showing on the phone moves over now
            moveToTV(url, room: room)
        } else if let showing, let room = roomCode(ofTVPage: showing) {
            // The Chromecast carried on with its game while the app was closed: it stays there, and a phone that's
            // only on Home goes back to it as a player
            tvURL = showing
            let path = phone?.currentURL?.path ?? ""
            if ["", "/", "/home"].contains(path) { phone?.load(joinURL(room: room)) }
        } else {
            tv.showWaiting()
        }
    }

    private func tvWentAway() {
        phone?.tvConnectionChanged()
        guard let url = tvURL else { return }
        // The game comes back to the phone, so it can be mirrored the old way
        let work = DispatchWorkItem { [weak self] in
            guard let self, self.tv == nil else { return }
            self.handBack = nil
            self.tvURL = nil
            self.phone?.load(url)
        }
        handBack = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: work)
    }

    private func moveToTV(_ url: URL, room: String) {
        castNote("Room \(room) moves to the TV")
        tvURL = url
        tv?.show(url)
        phone?.load(joinURL(room: room))
    }

    private func joinURL(room: String) -> URL {
        var join = URLComponents(url: baseURL.appendingPathComponent("join"), resolvingAgainstBaseURL: false)!
        join.queryItems = [URLQueryItem(name: "room", value: room)]
        return join.url!
    }
}

import Foundation
import GoogleCast

/**
 * 📺 Chromecasts and Google TVs: finding them on the Wi-Fi, and casting to one. The TV runs Game Temple's receiver
 * page (the Cast app 4EC063B0, public/cast/receiver.html), which shows the game's TV page itself: the picture is the
 * TV's own, as sharp as the TV, and the phone can lock or the app close while the game carries on there. Opening the
 * app again picks the cast back up (Google Cast resumes the session by itself).
 *
 * iOS asks the player once for Local Network access before the app can look for them. So the app only looks while
 * the Play on TV screen is up, and the first time only after a tap on "Look for a Chromecast" there, which says why.
 */
final class Chromecasts: NSObject {
    static let shared = Chromecasts()

    /// The Cast app "Game Temple" in the Google Cast SDK Developer Console (the same one the Android app and the
    /// website use). Info.plist's NSBonjourServices names it too.
    static let appID = "4EC063B0"
    static let namespace = "urn:x-cast:org.gametemple.cast"

    /// The player has looked for Chromecasts before, so iOS has already asked about the Local Network
    private static let hasLookedKey = "GTHasLookedForChromecasts"
    var hasLooked: Bool { UserDefaults.standard.bool(forKey: Self.hasLookedKey) }

    /// The Chromecast being cast to, from the moment casting starts (before it has said what it's showing)
    private(set) var current: CastTV?
    /// Called when Chromecasts turn up or go (the Play on TV screen lists them)
    var onListChanged: (() -> Void)?

    private var context: GCKCastContext { GCKCastContext.sharedInstance() }

    /// Called once, as the app opens
    func start() {
        let options = GCKCastOptions(discoveryCriteria: GCKDiscoveryCriteria(applicationID: Self.appID))
        // Looking for Chromecasts is what makes iOS ask about the Local Network: only when the player wants one
        options.disableDiscoveryAutostart = true
        options.startDiscoveryAfterFirstTapOnCastButton = false
        // Stop casting closes Game Temple on the TV too, rather than leaving the last page up
        options.stopReceiverApplicationWhenEndingSession = true
        // No usage reports to Google from the Cast SDK
        options.disableAnalyticsLogging = true
        GCKCastContext.setSharedInstanceWith(options)
        context.sessionManager.add(self)
        context.discoveryManager.add(self)
        castNote("Google Cast ready")
    }

    // MARK: - Finding them

    /// The Chromecasts and Google TVs found on the Wi-Fi that can run Game Temple
    var devices: [GCKDevice] {
        let discovery = context.discoveryManager
        return (0..<discovery.deviceCount).map { discovery.device(at: $0) }
    }

    /// Looks hard for Chromecasts, until stopLooking. The first time, iOS asks the player about the Local Network.
    func startLooking() {
        UserDefaults.standard.set(true, forKey: Self.hasLookedKey)
        let discovery = context.discoveryManager
        discovery.passiveScan = false
        if !discovery.discoveryActive { discovery.startDiscovery() }
        castNote("Looking for Chromecasts")
    }

    func stopLooking() {
        context.discoveryManager.stopDiscovery()
    }

    // MARK: - Casting

    /// Google Cast connects, then opens Game Temple on the TV (a few seconds): see started
    func cast(to device: GCKDevice) {
        castNote("Casting to \(device.friendlyName ?? "a Chromecast")")
        if !context.sessionManager.startSession(with: device) {
            CastCoordinator.shared.castDidNotStart()
        }
    }

    func stopCasting() {
        context.sessionManager.endSessionAndStopCasting(true)
    }

    /// Casting started (or came back after the app was away): the Chromecast becomes the TV once it has said what
    /// it's showing
    private func started(_ session: GCKCastSession) {
        if let old = current {
            if old.session === session {
                old.listen()
                return
            }
            ended()
        }
        let tv = CastTV(session: session)
        current = tv
        tv.onLeftGame = { [weak tv] in
            if let tv { CastCoordinator.shared.castLeftGame(tv) }
        }
        tv.start { [weak self, weak tv] showing in
            guard let self, let tv, self.current === tv else { return }
            CastCoordinator.shared.castDidConnect(tv, showing: showing)
        }
    }

    private func ended() {
        guard let tv = current else { return }
        current = nil
        tv.detach()
        CastCoordinator.shared.castDidEnd(tv)
    }
}

// MARK: - Google Cast's news

extension Chromecasts: GCKSessionManagerListener {
    @objc(sessionManager:willStartCastSession:)
    func sessionManager(_ sessionManager: GCKSessionManager, willStart session: GCKCastSession) {
        CastCoordinator.shared.castIsStarting(session.device.friendlyName ?? "your TV")
    }

    @objc(sessionManager:didStartCastSession:)
    func sessionManager(_ sessionManager: GCKSessionManager, didStart session: GCKCastSession) {
        started(session)
    }

    @objc(sessionManager:didResumeCastSession:)
    func sessionManager(_ sessionManager: GCKSessionManager, didResumeCastSession session: GCKCastSession) {
        started(session)
    }

    @objc(sessionManager:didEndCastSession:withError:)
    func sessionManager(_ sessionManager: GCKSessionManager, didEnd session: GCKCastSession, withError error: Error?) {
        if let error { castNote("Casting ended: \(error.localizedDescription)") }
        ended()
    }

    @objc(sessionManager:didFailToStartSession:withError:)
    func sessionManager(_ sessionManager: GCKSessionManager, didFailToStart session: GCKSession, withError error: Error) {
        castNote("Casting didn't start: \(error.localizedDescription)")
        CastCoordinator.shared.castDidNotStart()
    }

    // A moment offline (or the app away) usually comes straight back (didResumeCastSession): the game carries on
}

extension Chromecasts: GCKDiscoveryManagerListener {
    @objc func didUpdateDeviceList() {
        onListChanged?()
    }
}

/**
 * 📺 A Chromecast or Google TV the phone is casting to. This side sends it what to show and the remote's taps, over
 * the same channel and messages the website and the Android app use (src/cast/castSender.js, CastTV.kt;
 * receiver.html lists them).
 */
final class CastTV: NSObject, TV {
    let session: GCKCastSession
    private let channel = GCKGenericChannel(namespace: Chromecasts.namespace)

    /// The TV left the game by itself (the host tapped Home on it): it's waiting for the next one
    var onLeftGame: (() -> Void)?

    /// The TV's ⏸️ button, as it last said: "Pause the game", "Resume the game", or ""
    private var pause = ""
    /// Whether the TV last said it's showing a cast game's TV page
    private var inGame = false
    /// Answers this phone is waiting for, by their type
    private var waitingFor: [String: [Waiter]] = [:]

    init(session: GCKCastSession) {
        self.session = session
        super.init()
        channel.delegate = self
        listen()
    }

    var name: String { session.device.friendlyName ?? "your TV" }

    /// Asks the TV what it's showing, then says which game page that is (nil between games)
    func start(_ ready: @escaping (URL?) -> Void) {
        ask(["type": "status"], answer: "status", wait: 2.5) { [weak self] status in
            ready(self?.gamePage(status))
        }
    }

    /// After a moment away the session comes back: make sure its message channel is still on it
    func listen() {
        session.add(channel)
    }

    /// Casting stopped: no more messages, and nothing left to wait for
    func detach() {
        session.remove(channel)
        let waiting = waitingFor.values.flatMap { $0 }
        waitingFor.removeAll()
        waiting.forEach { $0.finish(nil) }
    }

    // MARK: TV

    func show(_ url: URL) {
        // The receiver takes a page of its own site: "/couchcast?room=CABC&role=caster"
        let parts = URLComponents(url: url, resolvingAgainstBaseURL: true)
        let path = (parts?.percentEncodedPath).flatMap { $0.isEmpty ? nil : $0 } ?? "/"
        let query = parts?.percentEncodedQuery.map { "?\($0)" } ?? ""
        send(["type": "show", "path": path + query])
    }

    func showWaiting() {
        send(["type": "waiting"])
    }

    func listButtons(_ done: @escaping ([RemoteButton]) -> Void) {
        ask(["type": "listButtons"], answer: "buttons", wait: 4) { answer in
            let rows = answer?["buttons"] as? [[String: Any]] ?? []
            done(rows.compactMap { row in
                guard let id = row["id"] as? String, !id.isEmpty, let label = row["label"] as? String, !label.isEmpty else { return nil }
                return RemoteButton(id: id, label: label)
            })
        }
    }

    func tapButton(id: String) {
        send(["type": "tap", "id": id])
    }

    /// The TV tells the phone whenever its ⏸️ button comes, goes or changes, so there's nothing to ask
    func pauseState(_ done: @escaping (String) -> Void) {
        done(pause)
    }

    /// The TV answers with its new pause state, which receive keeps
    func tapPause() {
        send(["type": "tapPause"])
    }

    func soundCheck(_ done: @escaping (String) -> Void) {
        ask(["type": "soundCheck"], answer: "soundCheck", wait: 12) { answer in
            let result = answer?["result"] as? [String: Any]
            func text(_ key: String) -> String {
                guard let value = result?[key] as? String, !value.isEmpty else { return "didn't run" }
                return value
            }
            done("Beep: \(text("beep"))\nMusic file: \(text("music"))\nThe TV's music button: \(text("musicSwitch"))")
        }
    }

    // MARK: Messages

    private func send(_ message: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: message),
              let text = String(data: data, encoding: .utf8) else { return }
        var error: GCKError?
        if !channel.sendTextMessage(text, error: &error) {
            castNote("The TV didn't get \(message["type"] ?? "a message"): \(error?.localizedDescription ?? "not connected")")
        }
    }

    /// Sends a message, then hands over the TV's answer of the given type (nil if none comes in time)
    private func ask(_ message: [String: Any], answer type: String, wait: TimeInterval, _ done: @escaping ([String: Any]?) -> Void) {
        let waiter = Waiter(done)
        waitingFor[type, default: []].append(waiter)
        DispatchQueue.main.asyncAfter(deadline: .now() + wait) { [weak self, weak waiter] in
            guard let waiter, !waiter.isFinished else { return }
            self?.waitingFor[type]?.removeAll { $0 === waiter }
            waiter.finish(nil)
        }
        send(message)
    }

    private func receive(_ text: String) {
        guard let data = text.data(using: .utf8),
              let message = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let type = message["type"] as? String else { return }
        switch type {
        case "status":
            // JSON's null arrives as NSNull: then the pause state is unchanged
            if let state = message["pause"] as? String { pause = state }
            switch message["showing"] as? String {
            case "game":
                inGame = gamePage(message) != nil
            case "waiting":
                let was = inGame
                inGame = false
                if was { onLeftGame?() }
            default:
                break   // "offline": the TV can't reach the site and keeps trying, still on the same game
            }
        case "pauseState":
            pause = message["state"] as? String ?? ""
        default:
            break
        }
        waitingFor.removeValue(forKey: type)?.forEach { $0.finish(message) }
    }

    /// The game page in a status message, as a full address like the phone's (nil when it isn't a game's TV page)
    private func gamePage(_ status: [String: Any]?) -> URL? {
        guard status?["showing"] as? String == "game",
              let page = status?["page"] as? String, page.hasPrefix("/"),
              let url = URL(string: page, relativeTo: CastCoordinator.shared.baseURL)?.absoluteURL,
              CastCoordinator.shared.roomCode(ofTVPage: url) != nil
        else { return nil }
        return url
    }

    /// Someone waiting for an answer: answered once, by the TV or by running out of time
    private final class Waiter {
        private let done: ([String: Any]?) -> Void
        private(set) var isFinished = false

        init(_ done: @escaping ([String: Any]?) -> Void) {
            self.done = done
        }

        func finish(_ answer: [String: Any]?) {
            guard !isFinished else { return }
            isFinished = true
            done(answer)
        }
    }
}

extension CastTV: GCKGenericChannelDelegate {
    @objc(castChannel:didReceiveTextMessage:withNamespace:)
    func cast(_ channel: GCKGenericChannel, didReceiveTextMessage message: String, withNamespace protocolNamespace: String) {
        receive(message)
    }
}

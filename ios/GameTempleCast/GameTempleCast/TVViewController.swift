import UIKit
import WebKit

final class TVSceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    /// The TV's scene: asked for by the phone's screen on iOS 27 and later (PhoneViewController.askForTVScreen),
    /// and by the Info.plist on older systems (AppDelegate)
    static func configuration() -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "TV", sessionRole: .windowExternalDisplayNonInteractive)
        config.delegateClass = TVSceneDelegate.self
        return config
    }

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        castNote("TV scene connecting: screen \(Int(windowScene.screen.bounds.width))×\(Int(windowScene.screen.bounds.height))")
        let window = UIWindow(windowScene: windowScene)
        let tv = TVViewController()
        window.rootViewController = tv
        window.isHidden = false
        self.window = window
        CastCoordinator.shared.screenDidConnect(tv)
    }

    func sceneDidDisconnect(_ scene: UIScene) {
        let tv = window?.rootViewController as? TVViewController
        window = nil
        if let tv { CastCoordinator.shared.screenDidDisconnect(tv) }
    }
}

/**
 * 📺 The TV's own screen, over AirPlay or a cable: a cast game's TV page, or a "start a game on your phone" card
 * between games. Nobody can touch this screen, so its buttons are pressed through the phone's TV remote.
 * (A Chromecast is the other kind of TV: CastTV.swift.)
 */
final class TVViewController: UIViewController, TV {
    private let webView = WebViews.make(isTV: true)
    private let waiting = UILabel()
    private var urlWatch: NSKeyValueObservation?
    private var soundWake: Timer?
    /// The game page this TV should be showing (nil between games)
    private var wanted: URL?
    private var retry: DispatchWorkItem?

    private let waitingText = "🏛️ Game Temple\n\nStart a Game-Cast game on your \(deviceWord)"
    private let offlineText = "📡 Can't reach Game Temple\n\nCheck your internet connection. Trying again…"

    /// iOS doesn't say which TV it's mirroring to
    var name: String { "your TV" }

    // A TV's screen can be swapped for a new one: the old one's sound taps stop with it
    deinit {
        soundWake?.invalidate()
        retry?.cancel()
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.12, green: 0.15, blue: 0.42, alpha: 1)
        webView.frame = view.bounds
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.isHidden = true
        // Nobody scrolls a TV, and there's nothing on it to keep clear of
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        // ⌨️ A web view makes room for the keyboard, but iOS reports the phone's keyboard in the phone's screen
        // coordinates, and those land on the TV's screen too. So typing on the phone pushed the TV's page up and
        // left a white bar under it, which stayed after the keyboard closed: "closed" is just below the phone's
        // screen (y 874 or so), still inside a 1080-point TV. The TV has no keyboard, so its web view doesn't listen.
        let keyboardNotes: [NSNotification.Name] = [
            UIResponder.keyboardWillShowNotification, UIResponder.keyboardDidShowNotification,
            UIResponder.keyboardWillHideNotification, UIResponder.keyboardDidHideNotification,
            UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardDidChangeFrameNotification,
        ]
        for name in keyboardNotes { NotificationCenter.default.removeObserver(webView, name: name, object: nil) }
        view.addSubview(webView)

        waiting.text = waitingText
        waiting.numberOfLines = 0
        waiting.textAlignment = .center
        waiting.textColor = .white
        waiting.font = .systemFont(ofSize: 44, weight: .bold)
        waiting.frame = view.bounds.insetBy(dx: 60, dy: 60)
        waiting.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(waiting)

        webView.navigationDelegate = self
        urlWatch = webView.observe(\.url, options: [.new]) { [weak self] webView, _ in
            guard let url = webView.url else { return }
            // A game page that couldn't load puts the address back to the blank page: it's still this TV's game
            if url.scheme == "about", self?.wanted != nil { return }
            if let self { CastCoordinator.shared.screenDidShow(url, on: self) }
        }
    }

    func show(_ url: URL) {
        loadViewIfNeeded()
        retry?.cancel()
        wanted = url
        waiting.isHidden = true
        webView.isHidden = false
        webView.load(URLRequest(url: url))
        // 🔊 The timer music and sound effects come from the page's audio engine, which only starts after a tap,
        // and nobody can tap a TV. The page switches it on for any tap, and a tap sent from the app counts:
        // so send one now and then (it's also how the sound comes back if iOS ever pauses it).
        soundWake?.invalidate()
        soundWake = Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in
            self?.webView.evaluateJavaScript(WebViews.wakeSoundScript)
        }
    }

    func showWaiting() {
        loadViewIfNeeded()
        soundWake?.invalidate()
        soundWake = nil
        retry?.cancel()
        wanted = nil
        waiting.text = waitingText
        webView.isHidden = true
        waiting.isHidden = false
        webView.load(URLRequest(url: URL(string: "about:blank")!))
    }

    func listButtons(_ done: @escaping ([RemoteButton]) -> Void) {
        guard !webView.isHidden else { return done([]) }
        webView.evaluateJavaScript(WebViews.listButtonsScript) { result, _ in
            let rows = (result as? [[String: Any]]) ?? []
            done(rows.compactMap { row in
                guard let id = row["id"] as? String, let label = row["label"] as? String else { return nil }
                return RemoteButton(id: id, label: label)
            })
        }
    }

    /// ⏸️ Whether the TV's game can be paused or resumed right now: "Pause the game", "Resume the game", or "" (neither)
    func pauseState(_ done: @escaping (String) -> Void) {
        guard !webView.isHidden else { return done("") }
        webView.evaluateJavaScript(WebViews.pauseStateScript) { result, _ in done(result as? String ?? "") }
    }

    func tapPause() {
        webView.evaluateJavaScript(WebViews.tapPauseScript)
    }

    func tapButton(id: String) {
        webView.evaluateJavaScript(WebViews.tapButtonScript(id: id))
    }

    /// 🔊 Plays a beep, then a few seconds of lobby music, from the TV's page, and reports whether each was allowed
    func soundCheck(_ done: @escaping (String) -> Void) {
        let musicURL = CastCoordinator.shared.baseURL.appendingPathComponent("audio/LobbyMusic.mp3").absoluteString
        webView.callAsyncJavaScript(WebViews.soundCheckScript, arguments: ["musicURL": musicURL], in: nil, in: .page) { result in
            let rows = (try? result.get()) as? [String: Any] ?? [:]
            func text(_ key: String) -> String { rows[key] as? String ?? "didn't run" }
            done("Beep: \(text("beep"))\nMusic file: \(text("music"))\nThe TV's music button: \(text("musicSwitch"))")
        }
    }
}

// MARK: - 📡 No internet

extension TVViewController: WKNavigationDelegate {
    /// Nobody can tap "Try Again" on a TV: it says what's wrong, and keeps trying
    private func loadFailed(_ error: Error) {
        let error = error as NSError
        // Not trouble: one page taking over from another
        if error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled { return }
        guard let url = wanted else { return }
        castNote("TV page didn't load: \(error.domain) \(error.code)")
        waiting.text = offlineText
        waiting.isHidden = false
        webView.isHidden = true
        retry?.cancel()
        let again = DispatchWorkItem { [weak self] in
            guard let self, self.wanted == url else { return }
            self.webView.load(URLRequest(url: url, timeoutInterval: 20))
        }
        retry = again
        DispatchQueue.main.asyncAfter(deadline: .now() + 3, execute: again)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        loadFailed(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        loadFailed(error)
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        guard wanted != nil, webView.url?.scheme != "about" else { return }
        waiting.isHidden = true
        webView.isHidden = false
    }

    /// iOS closed the page to save memory, which leaves the TV blank: bring the game back
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        castNote("iOS closed the TV's page")
        if let url = wanted { webView.load(URLRequest(url: url)) }
    }
}

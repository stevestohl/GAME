import UIKit
import WebKit
import AVFoundation

final class PhoneSceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: windowScene)
        let phone = PhoneViewController()
        window.rootViewController = phone
        window.makeKeyAndVisible()
        self.window = window
        // An iPad's second window waits its turn (sceneDidBecomeActive, CastCoordinator.phoneDidShow)
        if CastCoordinator.shared.phone == nil { CastCoordinator.shared.phone = phone }
        #if DEBUG
        // The simulator can't always attach a TV: -GTFakeTV YES draws one in a corner of the phone instead
        if UserDefaults.standard.bool(forKey: "GTFakeTV") { phone.showPretendTV() }
        // -GTFakeTVAfter 10: the pretend TV arrives 10 seconds in, to test "Play on TV" waiting for it
        let delay = UserDefaults.standard.double(forKey: "GTFakeTVAfter")
        if delay > 0 { DispatchQueue.main.asyncAfter(deadline: .now() + delay) { phone.showPretendTV() } }
        #endif
    }

    /// iPad: the window paired with the TV was closed or put away, and this one is in front: it takes over
    func sceneDidBecomeActive(_ scene: UIScene) {
        guard let phone = window?.rootViewController as? PhoneViewController else { return }
        let paired = CastCoordinator.shared.phone
        if paired == nil || paired?.view.window?.windowScene?.activationState != .foregroundActive {
            CastCoordinator.shared.phone = phone
        }
        // Back from Control Center or the lock screen: if the TV is showing a copy of the phone, get its own screen back
        phone.checkTVScreenSoon()
    }
}

/**
 * 📱 The phone: the website, plus a menu button (three lines) while a TV is connected. The TV can't be tapped,
 * so its menu lists the buttons on the TV's screen (Play Again, Home, Pause...) and taps them for you.
 */
final class PhoneViewController: UIViewController {
    private let webView = WebViews.make()
    private var urlWatch: NSKeyValueObservation?
    /// ☰ The TV's menu
    private let remoteButton = UIButton(type: .system)
    /// ⏸️ Pauses (or resumes) the game on the TV: the pause button is on the TV's screen, which nobody can tap
    private let pauseButton = UIButton(type: .system)
    private let tvButtons = UIStackView()
    private var pauseWatch: Timer?
    /// What the pause button was last set to show ("Pause the game", "Resume the game", or "" for hidden)
    private var shownPauseState: String?
    private let pageEdge = PageEdgeView()
    /// The page reaches the bottom of the screen, and the TV buttons sit in its corner (unless a test ad is showing)
    private var webViewBottom: NSLayoutConstraint!
    private var tvButtonsBottom: NSLayoutConstraint!
    #if GT_ADS
    /// 📢 The ads test app's banner, while the phone waits in a lobby (LobbyAds.swift)
    private var lobbyAds: LobbyAds?
    #endif
    /// 🛟 The no-internet screen, outside links and pop-up messages
    private lazy var siteGuard = SiteGuard(webView: webView, host: self)
    /// iOS 27's hold on the TV's own screen (a UISceneAccessoryRegistration), kept for as long as the phone's screen is up
    private var tvScreen: AnyObject?

    var currentURL: URL? { webView.url }

    override func viewDidLoad() {
        super.viewDidLoad()
        // The site's navy (like the launch screen), so the moment before the page appears isn't a black or white flash
        view.backgroundColor = UIColor(named: "LaunchNavy") ?? .black
        askForTVScreen()
        watchForMirroringFallback()
        NotificationCenter.default.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { [weak self] _ in
            self?.checkForSoundOnlySoon()
        }
        #if DEBUG
        logTVScreenChanges()
        #endif
        webView.allowsBackForwardNavigationGestures = true
        // 🎨 Past the end of a page, where the home bar is, the web view shows what's behind it: on pages that fit
        // the screen (like Join Room) that's a strip under the page after the first swipe. Behind it, carry on the
        // bottom edge of the site's background, in whatever theme the site is showing.
        webView.backgroundColor = .clear
        webView.configuration.userContentController.add(pageEdge, name: "gtPageEdge")
        webView.configuration.userContentController.addUserScript(WKUserScript(source: WebViews.pageEdgeScript, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        webViewBottom = webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            webViewBottom,
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        pageEdge.translatesAutoresizingMaskIntoConstraints = false
        view.insertSubview(pageEdge, belowSubview: webView)
        NSLayoutConstraint.activate([
            pageEdge.topAnchor.constraint(equalTo: webView.topAnchor),
            pageEdge.bottomAnchor.constraint(equalTo: webView.bottomAnchor),
            pageEdge.leadingAnchor.constraint(equalTo: webView.leadingAnchor),
            pageEdge.trailingAnchor.constraint(equalTo: webView.trailingAnchor),
        ])

        Self.makeRound(remoteButton, symbol: "line.3.horizontal")
        remoteButton.accessibilityLabel = "TV menu"
        // A real menu, straight from the button. It asks the TV what's on its screen each time it opens.
        remoteButton.menu = UIMenu(title: "On the TV", children: [
            UIDeferredMenuElement.uncached { [weak self] done in
                guard let self else { return done([]) }
                self.tvMenuItems(done)
            },
        ])
        remoteButton.showsMenuAsPrimaryAction = true
        remoteButton.preferredMenuElementOrder = .fixed   // first item at the top, even though it opens upwards
        Self.makeRound(pauseButton, symbol: "pause.fill")
        pauseButton.addTarget(self, action: #selector(tapPause), for: .touchUpInside)
        pauseButton.isHidden = true
        // In the lower left: the game's pages keep the room code in the lower right
        tvButtons.addArrangedSubview(remoteButton)
        tvButtons.addArrangedSubview(pauseButton)
        tvButtons.spacing = 10
        tvButtons.translatesAutoresizingMaskIntoConstraints = false
        tvButtons.isHidden = true
        view.addSubview(tvButtons)
        tvButtonsBottom = tvButtons.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -12)
        NSLayoutConstraint.activate([
            tvButtons.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 12),
            tvButtonsBottom,
        ])
        #if GT_ADS
        lobbyAds = LobbyAds(host: self, webView: webView, normalLayout: [webViewBottom, tvButtonsBottom], tvButtons: tvButtons)
        #endif

        siteGuard.start()

        // The website changes pages without reloading: follow its address instead
        urlWatch = webView.observe(\.url, options: [.new]) { [weak self] webView, _ in
            if let self, let url = webView.url { CastCoordinator.shared.phoneDidShow(url, on: self) }
        }
        load(CastCoordinator.shared.baseURL.appendingPathComponent("home"))
        #if DEBUG
        // -GTStartPath "/couchcast?room=TEST&role=caster": a moment after Home, go to another page, like a game's TV
        // page, to test "Play on TV" without tapping through the site
        if let path = UserDefaults.standard.string(forKey: "GTStartPath"),
           let url = URL(string: path, relativeTo: CastCoordinator.shared.baseURL)?.absoluteURL {
            DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in self?.load(url) }
        }
        #endif
    }

    func load(_ url: URL) {
        siteGuard.load(url)
    }

    #if GT_ADS
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        lobbyAds?.layoutChanged()
    }
    #endif

    // MARK: - 📺 The TV's own screen (iOS 27)

    /// 📺 Since iOS 27, a TV connected over AirPlay (Screen Mirroring) or a cable only gets its own screen if the app
    /// asks for one from a view controller like this; the Info.plist's TV scene is no longer enough, and without this
    /// the TV just mirrors the phone and "Play on TV" waits forever. (Older systems use the Info.plist, see AppDelegate.)
    /// Asked once, when the app opens: iOS then gives the TV its own screen whenever Screen Mirroring starts, whether
    /// that's before the app opens or from Control Center over it (tested on an iPhone with iOS 27.2.1 and a Roku).
    private func askForTVScreen() {
        guard #available(iOS 27.0, *) else { return }
        let registration = registerSceneAccessory(.externalNonInteractive(sceneConfiguration: TVSceneDelegate.configuration()))
        registration.isEnabled = true
        tvScreen = registration
        castNote("Asked iOS for the TV's own screen")
    }

    // MARK: - 📺 The TV going back to a copy of the phone (iOS 27)

    /// How many times the TV's own screen has been asked for again since it went away (see checkTVScreenSoon)
    private var tvScreenRetries = 0
    private var tvScreenCheck: DispatchWorkItem?
    /// How long to wait before each new ask: long enough for iOS's own quick swap of the TV's screen
    /// (connect, disconnect, connect within a split second) to finish first, then a little longer each time
    private let tvScreenRetryDelays: [TimeInterval] = [1, 3, 8]

    /// Whether iOS is sending a copy of this screen somewhere: Screen Mirroring with no TV screen of the app's own
    /// (or a screen recording). It reads false while the TV has the app's own screen.
    private var isMirrored: Bool {
        #if DEBUG
        if pretendMirrored { return true }
        #endif
        return view.window?.windowScene?.traitCollection.sceneCaptureState == .active
    }
    #if DEBUG
    /// -GTDropTVAfter: the simulator's TV goes black instead of showing a copy of the phone, and the phone never
    /// reads as mirrored there, so the test pretends it is until the TV's screen is back
    private var pretendMirrored = false
    #endif

    /// 📺 iOS 27 sometimes takes the TV's own screen away while Screen Mirroring carries on, and the TV then shows a
    /// copy of the phone instead of the Game Temple card: noticed after a game ends, or after leaving one. An iPhone's
    /// cast log with a Roku shows it: "TV disconnected", then "phone is mirrored", with nothing from the app in between.
    /// A fresh request, like the one the app makes when it opens (which gets the TV's screen within a second even
    /// with Screen Mirroring already on), brings it back, and the TV shows the Game Temple card until the next game.
    /// Stopping Screen Mirroring isn't affected: then nothing is being mirrored, and this leaves the TV alone.
    func checkTVScreenSoon() {
        guard #available(iOS 27.0, *), tvScreen != nil else { return }
        #if DEBUG
        if CastCoordinator.shared.isTVConnected { pretendMirrored = false }
        #endif
        if CastCoordinator.shared.isTVConnected || !isMirrored {
            // The TV has its own screen, or Screen Mirroring stopped: nothing to bring back
            tvScreenRetries = 0
            tvScreenCheck?.cancel()
            tvScreenCheck = nil
            return
        }
        guard tvScreenCheck == nil, tvScreenRetries < tvScreenRetryDelays.count else { return }
        let check = DispatchWorkItem { [weak self] in
            guard let self else { return }
            self.tvScreenCheck = nil
            self.askAgainForTVScreen()
        }
        tvScreenCheck = check
        DispatchQueue.main.asyncAfter(deadline: .now() + tvScreenRetryDelays[tvScreenRetries], execute: check)
    }

    private func askAgainForTVScreen() {
        guard #available(iOS 27.0, *) else { return }
        // Only the screen paired with the TV, while it's in front: not under Control Center (coming back out of it
        // checks again, in sceneDidBecomeActive), and not an iPad's other window
        guard CastCoordinator.shared.phone === self, !CastCoordinator.shared.isTVConnected, isMirrored,
              view.window?.windowScene?.activationState == .foregroundActive
        else { return }
        tvScreenRetries += 1
        castNote("The TV is showing a copy of the phone: asking iOS for its own screen again (\(tvScreenRetries) of \(tvScreenRetryDelays.count))")
        if let old = tvScreen as? UISceneAccessoryRegistration { unregisterSceneAccessory(old) }
        tvScreen = nil
        askForTVScreen()
        // Still no TV screen in a moment? Ask once or twice more, then leave it (the counter starts over once the
        // TV has its own screen again, or Screen Mirroring stops)
        checkTVScreenSoon()
    }

    /// The phone starts or stops being mirrored. (The TV going away also calls checkTVScreenSoon, in tvConnectionChanged.)
    private func watchForMirroringFallback() {
        registerForTraitChanges([UITraitSceneCaptureState.self]) { (self: PhoneViewController, _: UITraitCollection) in
            self.checkTVScreenSoon()
        }
        #if DEBUG
        // -GTDropTVAfter 20: 20 seconds in, take the TV's screen away the way iOS sometimes does, leaving the TV
        // mirroring the phone, to test that it comes back (the simulator's TV never loses it by itself)
        let delay = UserDefaults.standard.double(forKey: "GTDropTVAfter")
        if delay > 0, #available(iOS 27.0, *) {
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
                guard let self, let registration = self.tvScreen as? UISceneAccessoryRegistration else { return }
                castNote("Test: taking the TV's own screen away")
                self.pretendMirrored = true
                registration.isEnabled = false
            }
        }
        #endif
    }

    #if DEBUG
    /// 🩺 Every change in what iOS says about the TV, for the log (castNote's cast-log.txt)
    private func logTVScreenChanges() {
        registerForTraitChanges([UITraitSceneCaptureState.self]) { (self: PhoneViewController, _: UITraitCollection) in
            castNote("Mirroring changed: \(self.tvScreenState)")
        }
        var last = ""
        Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] timer in
            guard let self else { return timer.invalidate() }
            let state = self.tvScreenState
            if state != last { last = state; castNote("TV screen: \(state)") }
        }
    }

    /// What iOS says about the TV right now
    private var tvScreenState: String {
        var parts: [String] = []
        if #available(iOS 27.0, *), let registration = tvScreen as? UISceneAccessoryRegistration {
            parts.append("available \(registration.isAvailable), enabled \(registration.isEnabled)")
        }
        let mirrored = view.window?.windowScene?.traitCollection.sceneCaptureState == .active
        parts.append(mirrored ? "phone is mirrored" : "phone not mirrored")
        parts.append(CastCoordinator.shared.isTVConnected ? "TV screen connected" : "no TV screen")
        let route = AVAudioSession.sharedInstance().currentRoute.outputs.map { "\($0.portName) (\($0.portType.rawValue))" }
        parts.append("sound to: \(route.joined(separator: ", "))")
        return parts.joined(separator: ", ")
    }
    #endif

    #if DEBUG
    /// For testing without a TV: a 1920×1080 TV screen, shrunk into the bottom corner, that nobody can tap (like a real one)
    func showPretendTV() {
        loadViewIfNeeded()
        let tv = TVViewController()
        addChild(tv)
        let box = UIView(frame: CGRect(x: 0, y: 0, width: 1920, height: 1080))
        box.isUserInteractionEnabled = false
        box.layer.borderColor = UIColor.white.cgColor
        box.layer.borderWidth = 6
        tv.view.frame = box.bounds
        box.addSubview(tv.view)
        tv.didMove(toParent: self)
        let scale: CGFloat = 300 / 1920
        box.transform = CGAffineTransform(scaleX: scale, y: scale)
        view.addSubview(box)
        box.center = CGPoint(x: 8 + 150, y: view.bounds.height - 110)
        view.bringSubviewToFront(tvButtons)   // the TV buttons share its corner
        CastCoordinator.shared.screenDidConnect(tv)
    }
    #endif

    /// A TV is connected, and this is the screen paired with it (an iPad can have another window of the app open)
    private var hasTV: Bool { CastCoordinator.shared.isTVConnected && CastCoordinator.shared.phone === self }

    func tvConnectionChanged() {
        tvButtons.isHidden = !hasTV
        watchPauseButton()
        if CastCoordinator.shared.phone === self { checkTVScreenSoon() }
        // The TV came on while "Play on TV" was waiting: say so, then let the game move over
        if hasTV, let guide = connectGuide {
            connectGuide = nil
            guide.showConnected { [weak guide] in guide?.dismiss(animated: true) }
        }
    }

    // MARK: - 📺 Play on TV

    private weak var connectGuide: ConnectTVViewController?

    /// A game started with no TV connected: show how to connect one, and wait
    func showConnectGuide(room: String) {
        guard connectGuide == nil, presentedViewController == nil else { return }
        let guide = ConnectTVViewController()
        guide.onUsePhone = { [weak self, weak guide] in
            CastCoordinator.shared.playOnPhone(room: room)
            if self?.connectGuide === guide { self?.connectGuide = nil }
            guide?.dismiss(animated: true)
        }
        // ‹ Back: the wrong game, or changed their mind. Back to the page the game was started from.
        guide.onBack = { [weak self, weak guide] in
            if self?.connectGuide === guide { self?.connectGuide = nil }
            guide?.dismiss(animated: true)
            self?.leaveGamePage()
        }
        // The whole screen, so the TV page's "turn your phone sideways" behind it doesn't muddle the steps.
        // Its "No TV? Show the game on this phone" button and ‹ Back are the ways out.
        // 📺 Over the phone's screen, not instead of it: iOS 27 only gives the TV its own screen while the view
        // controller that asked for it (askForTVScreen) is still on screen. With .fullScreen it's taken away under the
        // guide, so mirroring did nothing until "No TV?" was tapped (seen in the simulator on an iPad, iOS 27.0).
        guide.modalPresentationStyle = .overFullScreen
        guide.modalPresentationCapturesStatusBarAppearance = true
        connectGuide = guide
        present(guide, animated: true)
        checkForSoundOnlySoon()
    }

    /// A Chromecast was picked: it takes a few seconds to open the game
    func castIsStarting(_ name: String) {
        connectGuide?.showConnecting(to: name)
    }

    /// Casting didn't get going (or stopped before the TV showed anything): the guide waits again
    func castDidNotStart() {
        connectGuide?.showCastDidNotStart()
    }

    /// Back from a game's TV page to the page before it (the game's setup screen), or the home page if there isn't one
    private func leaveGamePage() {
        if webView.canGoBack {
            webView.goBack()
        } else {
            load(CastCoordinator.shared.baseURL.appendingPathComponent("home"))
        }
    }

    // MARK: - 🔊 Sound on the TV, but not the game

    /// The AirPlay devices already told about, so the tip shows once for each while the app is open
    private var soundOnlyTipped: Set<String> = []
    private var soundOnlyCheck: DispatchWorkItem?

    /// iOS sometimes offers "Tap to AirPlay" for the TV in a banner as the app opens. That sends only the sound, and
    /// apps can't stop the banner or switch Screen Mirroring on, so whoever tapped it hears the game on the TV but
    /// doesn't see it. Checked a moment after the sound moves, or a game starts: Screen Mirroring brings the TV's own
    /// screen within a split second, and it shouldn't get the tip.
    private func checkForSoundOnlySoon() {
        soundOnlyCheck?.cancel()
        let check = DispatchWorkItem { [weak self] in self?.tipIfSoundOnly() }
        soundOnlyCheck = check
        DispatchQueue.main.asyncAfter(deadline: .now() + 2, execute: check)
    }

    private func tipIfSoundOnly() {
        guard !CastCoordinator.shared.isTVConnected,
              view.window?.windowScene?.traitCollection.sceneCaptureState != .active,
              let airPlay = AVAudioSession.sharedInstance().currentRoute.outputs.first(where: { $0.portType == .airPlay }),
              !soundOnlyTipped.contains(airPlay.portName)
        else { return }
        soundOnlyTipped.insert(airPlay.portName)
        castNote("Only the sound is going to \(airPlay.portName)")
        let tip = UIAlertController(
            title: "🔊 That's just the sound",
            message: "Sound is going to \(airPlay.portName), but the game isn't on your TV. To put it there, swipe down from the top-right corner of your screen, tap Screen Mirroring, then pick your TV.",
            preferredStyle: .alert
        )
        tip.addAction(UIAlertAction(title: "OK", style: .default))
        var top: UIViewController = self
        while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
        top.present(tip, animated: true)
    }

    /// ⏸️ Shows the pause button whenever the TV's game has one (only while a round is running), saying what it'll do
    private func watchPauseButton() {
        pauseWatch?.invalidate()
        pauseWatch = nil
        guard hasTV else { return showPause("") }
        pauseWatch = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            CastCoordinator.shared.tv?.pauseState { self?.showPause($0) }
        }
    }

    private func showPause(_ state: String) {
        guard state != shownPauseState else { return }
        shownPauseState = state
        pauseButton.configuration?.image = Self.icon(state.hasPrefix("Resume") ? "play.fill" : "pause.fill")
        pauseButton.accessibilityLabel = state.isEmpty ? nil : state
        pauseButton.isHidden = state.isEmpty
    }

    @objc private func tapPause() {
        guard let tv = CastCoordinator.shared.tv else { return }
        tv.tapPause()
        // Show the change straight away, not on the next check
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in tv.pauseState { self?.showPause($0) } }
    }

    // MARK: - ☰ The TV's menu

    /// The TV's menu right now: the buttons on the TV's screen (which nobody can tap), then a sound check
    private func tvMenuItems(_ done: @escaping ([UIMenuElement]) -> Void) {
        guard let tv = CastCoordinator.shared.tv else {
            return done([UIAction(title: "No TV connected", attributes: .disabled) { _ in }])
        }
        tv.listButtons { [weak self] buttons in
            var onScreen: [UIMenuElement] = buttons.map { button in
                UIAction(title: button.label, image: Self.symbol(for: button.label).flatMap { UIImage(systemName: $0) }) { _ in
                    tv.tapButton(id: button.id)
                }
            }
            if onScreen.isEmpty {
                onScreen = [UIAction(title: "Nothing to tap on the TV right now", attributes: .disabled) { _ in }]
            }
            let soundCheck = UIAction(title: "Sound check", image: UIImage(systemName: "speaker.wave.3")) { _ in
                self?.runSoundCheck(on: tv)
            }
            var tvItems: [UIMenuElement] = [soundCheck]
            // A Chromecast carries on by itself until it's told to stop (AirPlay stops from Control Center)
            if tv is CastTV {
                tvItems.append(UIAction(title: "Stop casting to \(tv.name)", image: UIImage(systemName: "xmark.circle"), attributes: .destructive) { _ in
                    Chromecasts.shared.stopCasting()
                })
            }
            done([UIMenu(options: .displayInline, children: onScreen), UIMenu(options: .displayInline, children: tvItems)])
        }
    }

    /// An icon for a button on the TV, from what it says, for the few that every game has
    private static func symbol(for label: String) -> String? {
        let text = label.lowercased()
        let icons = [
            ("pause", "pause.fill"), ("resume", "play.fill"),
            ("mute", "speaker.slash"), ("music on", "speaker.wave.2"),
            ("again", "arrow.counterclockwise"), ("home", "house"),
        ]
        return icons.first { text.contains($0.0) }?.1
    }

    private static func icon(_ symbol: String) -> UIImage? {
        UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 20, weight: .bold))
    }

    /// The phone's TV buttons: white icons on round dark glass with a white rim and a shadow, big enough to hit easily
    private static func makeRound(_ button: UIButton, symbol: String) {
        var look = UIButton.Configuration.filled()
        look.image = icon(symbol)
        look.cornerStyle = .capsule
        look.baseBackgroundColor = UIColor(white: 0.05, alpha: 0.8)
        look.baseForegroundColor = .white
        look.background.strokeColor = UIColor(white: 1, alpha: 0.75)
        look.background.strokeWidth = 1.5
        button.configuration = look
        button.layer.shadowColor = UIColor.black.cgColor
        button.layer.shadowOpacity = 0.4
        button.layer.shadowRadius = 6
        button.layer.shadowOffset = CGSize(width: 0, height: 2)
        button.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            button.widthAnchor.constraint(equalToConstant: 52),
            button.heightAnchor.constraint(equalToConstant: 52),
        ])
    }

    /// Plays a test sound from the TV's page, then shows what happened, and (for the TV's own screen, whose sound is
    /// the phone's) where iOS is sending sound. A Chromecast plays its own.
    private func runSoundCheck(on tv: TV) {
        tv.soundCheck { [weak self] report in
            var message = "You should have heard a beep, then a few seconds of music, on the TV.\n\n\(report)"
            if tv is TVViewController {
                let session = AVAudioSession.sharedInstance()
                let outputs = session.currentRoute.outputs.map { "\($0.portName) (\($0.portType.rawValue))" }.joined(separator: ", ")
                message += "\nSound is going to: \(outputs.isEmpty ? "nowhere" : outputs)\nSound mode: \(session.category.rawValue.replacingOccurrences(of: "AVAudioSessionCategory", with: ""))"
            }
            castLog.notice("Sound check: \(message, privacy: .public)")
            let alert = UIAlertController(title: "Sound check", message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default))
            self?.present(alert, animated: true)
        }
    }
}

/// 🎨 Behind the phone's web view: the colours along the bottom edge of the site's background, left to right, sent
/// by WebViews.pageEdgeScript. They show past the end of the page, where the home bar is.
private final class PageEdgeView: UIView, WKScriptMessageHandler {
    override class var layerClass: AnyClass { CAGradientLayer.self }
    private var gradient: CAGradientLayer { layer as! CAGradientLayer }

    override init(frame: CGRect) {
        super.init(frame: frame)
        gradient.startPoint = CGPoint(x: 0, y: 0.5)
        gradient.endPoint = CGPoint(x: 1, y: 0.5)
        // The home screen's blue, until the site says otherwise
        show([[56, 73, 145], [88, 110, 199], [66, 82, 149]])
    }

    required init?(coder: NSCoder) { fatalError("Not used from a storyboard") }

    private func show(_ colors: [[Double]]) {
        gradient.colors = colors.map { UIColor(red: $0[0] / 255, green: $0[1] / 255, blue: $0[2] / 255, alpha: 1).cgColor }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let edge = message.body as? [[NSNumber]], edge.count >= 2, edge.allSatisfy({ $0.count == 3 }) else { return }
        show(edge.map { $0.map { min(max($0.doubleValue, 0), 255) } })
    }
}

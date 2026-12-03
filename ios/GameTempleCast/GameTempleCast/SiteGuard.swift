import UIKit
import WebKit
import Network
import SafariServices

/**
 * 🛟 Looks after the phone's web view:
 * - no internet (or the site can't be reached): a screen that says so, with Try Again, instead of a blank page.
 *   It also tries again by itself when the internet comes back.
 * - the internet drops during a game: a small note at the top, and the page stays up (the game reconnects by itself)
 * - links to other websites (like Credits) open in a Safari sheet, and email links open Mail, so the game isn't lost
 * - the site's pop-up messages (alert and confirm), which a web view otherwise drops without showing
 */
final class SiteGuard: NSObject {
    private let webView: WKWebView
    private unowned let host: UIViewController
    private let trouble = TroubleView()
    private let note = OfflineNote()
    private let network = NWPathMonitor()
    private var isOnline = true

    /// The last page asked for, to try again
    private var wanted: URL?
    /// Whether the site has drawn a page since the last load: a page's first file can arrive and the rest not
    private var hasDrawn = false
    private var drawWatch: Timer?
    private var noteDelay: DispatchWorkItem?

    /// How long a page gets to show up before the trouble screen does (it goes away by itself if the page then appears)
    private let patience: TimeInterval = 20

    init(webView: WKWebView, host: UIViewController) {
        self.webView = webView
        self.host = host
    }

    deinit {
        network.cancel()
        drawWatch?.invalidate()
    }

    func start() {
        webView.navigationDelegate = self
        webView.uiDelegate = self

        let view: UIView = host.view
        for (extra, top) in [(trouble, view.topAnchor), (note, view.safeAreaLayoutGuide.topAnchor)] as [(UIView, NSLayoutYAxisAnchor)] {
            extra.isHidden = true
            extra.translatesAutoresizingMaskIntoConstraints = false
            view.insertSubview(extra, aboveSubview: webView)
            extra.topAnchor.constraint(equalTo: top, constant: extra === note ? 6 : 0).isActive = true
        }
        NSLayoutConstraint.activate([
            trouble.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            trouble.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            trouble.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            note.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            note.widthAnchor.constraint(lessThanOrEqualTo: view.widthAnchor, constant: -24),
        ])
        trouble.onTryAgain = { [weak self] in self?.tryAgain() }

        network.pathUpdateHandler = { [weak self] path in self?.networkChanged(isOnline: path.status == .satisfied) }
        network.start(queue: .main)
        #if DEBUG
        // -GTOfflineAfter 10: pretend the internet drops 10 seconds in, for 8 seconds (the simulator shares the Mac's)
        let delay = UserDefaults.standard.double(forKey: "GTOfflineAfter")
        if delay > 0 {
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in self?.networkChanged(isOnline: false) }
            DispatchQueue.main.asyncAfter(deadline: .now() + delay + 8) { [weak self] in self?.networkChanged(isOnline: true) }
        }
        #endif
    }

    func load(_ url: URL) {
        wanted = url
        webView.load(URLRequest(url: url, timeoutInterval: patience))
    }

    // MARK: - The internet

    private func networkChanged(isOnline now: Bool) {
        guard now != isOnline else { return }
        isOnline = now
        castNote(now ? "The internet is back" : "The internet went off")
        noteDelay?.cancel()
        noteDelay = nil
        if now {
            note.isHidden = true
            // A moment for the connection to settle
            if !trouble.isHidden {
                DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
                    guard let self, self.isOnline, !self.trouble.isHidden else { return }
                    self.tryAgain()
                }
            }
        } else {
            // Moving from Wi-Fi to cellular is off for a moment: that isn't worth a note
            let show = DispatchWorkItem { [weak self] in
                guard let self, !self.isOnline, self.trouble.isHidden, self.hasDrawn else { return }
                self.note.isHidden = false
                UIAccessibility.post(notification: .announcement, argument: self.note.text)
            }
            noteDelay = show
            DispatchQueue.main.asyncAfter(deadline: .now() + 2, execute: show)
        }
    }

    // MARK: - The trouble screen

    private func showTrouble() {
        note.isHidden = true
        trouble.show(isOnline: isOnline)
    }

    private func hideTrouble() {
        trouble.isHidden = true
    }

    private func tryAgain() {
        trouble.showTrying()
        load(wanted ?? CastCoordinator.shared.baseURL.appendingPathComponent("home"))
    }

    /// Watches for the site to draw something. (A page that isn't the site's own counts as drawn.)
    private func watchForDrawing() {
        hasDrawn = false
        drawWatch?.invalidate()
        let began = Date()
        drawWatch = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] timer in
            guard let self else { return timer.invalidate() }
            self.webView.evaluateJavaScript(Self.hasDrawnScript) { [weak self] result, _ in
                guard let self, timer.isValid else { return }
                if result as? Bool == true {
                    timer.invalidate()
                    self.hasDrawn = true
                    self.hideTrouble()
                } else if !self.isOnline || Date().timeIntervalSince(began) > self.patience {
                    if self.trouble.isHidden || self.trouble.isTrying { self.showTrouble() }
                }
            }
        }
    }

    private static let hasDrawnScript = """
        (() => {
            const page = document.getElementById('content');
            return document.readyState !== 'loading' && (!page || page.childElementCount > 0);
        })()
        """

    private func loadFailed(_ error: Error) {
        let error = error as NSError
        // Not trouble: one page taking over from another, or a page this class turned away
        if error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled { return }
        if error.domain == "WebKitErrorDomain" && error.code == 102 { return }
        castNote("Page didn't load: \(error.domain) \(error.code)")
        if let url = error.userInfo[NSURLErrorFailingURLErrorKey] as? URL, isOurs(url) { wanted = url }
        drawWatch?.invalidate()
        showTrouble()
    }

    // MARK: - Links

    private func isOurs(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased(), let ours = CastCoordinator.shared.baseURL.host?.lowercased() else { return false }
        return host == ours || host == "www.\(ours)"
    }

    /// Another website, over the game: closing it goes straight back
    private func openWebsite(_ url: URL) {
        let safari = SFSafariViewController(url: url)
        safari.dismissButtonStyle = .close
        host.topmost.present(safari, animated: true)
    }

    /// An email (or phone, or App Store) link
    private func openApp(for url: URL) {
        UIApplication.shared.open(url) { [weak self] opened in
            guard !opened, let self, url.scheme?.lowercased() == "mailto" else { return }
            // No email app on this phone: show the address instead
            let address = URLComponents(url: url, resolvingAgainstBaseURL: false)?.path ?? ""
            let alert = UIAlertController(title: "Email us", message: address, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "Copy", style: .default) { _ in UIPasteboard.general.string = address })
            alert.addAction(UIAlertAction(title: "Close", style: .cancel))
            self.host.topmost.present(alert, animated: true)
        }
    }
}

// MARK: - Pages coming and going

extension SiteGuard: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        // Something inside the page (like a video) is its own business
        let isPage = navigationAction.targetFrame?.isMainFrame ?? true
        guard isPage, let url = navigationAction.request.url, let scheme = url.scheme?.lowercased() else { return decisionHandler(.allow) }
        switch scheme {
        case "http", "https":
            if isOurs(url) {
                if navigationAction.targetFrame != nil { wanted = url }
                return decisionHandler(.allow)
            }
            decisionHandler(.cancel)
            openWebsite(url)
        case "about", "blob", "data":
            decisionHandler(.allow)
        case "mailto", "tel", "sms", "itms-apps", "itms-appss":
            decisionHandler(.cancel)
            if navigationAction.navigationType == .linkActivated { openApp(for: url) }
        default:
            decisionHandler(.cancel)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping @MainActor @Sendable (WKNavigationResponsePolicy) -> Void) {
        // The web host answered, but it's having trouble: its error page isn't for players
        if navigationResponse.isForMainFrame, let status = (navigationResponse.response as? HTTPURLResponse)?.statusCode, status >= 500 {
            decisionHandler(.cancel)
            castNote("The web host answered \(status)")
            drawWatch?.invalidate()
            showTrouble()
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        watchForDrawing()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        loadFailed(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        loadFailed(error)
    }

    /// iOS closed the page to save memory, which leaves it blank: bring it back (a game rejoins by itself)
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        castNote("iOS closed the page")
        load(webView.url ?? wanted ?? CastCoordinator.shared.baseURL.appendingPathComponent("home"))
    }
}

// MARK: - New tabs and pop-up messages

extension SiteGuard: WKUIDelegate {
    /// A link that asks for a new tab. One to another website is already in a Safari sheet; the site's own stays here.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, isOurs(url) { load(url) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor @Sendable () -> Void) {
        let answer = Answer { _ in completionHandler() }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in answer.give(true) })
        host.topmost.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor @Sendable (Bool) -> Void) {
        let answer = Answer { completionHandler($0) }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in answer.give(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in answer.give(true) })
        host.topmost.present(alert, animated: true)
    }

    /// The page waits for an answer, and the app crashes if it never gets one: so if the message is taken down
    /// without a tap (something behind it closed), that's a no
    private final class Answer {
        private var reply: ((Bool) -> Void)?
        init(_ reply: @escaping (Bool) -> Void) { self.reply = reply }
        func give(_ yes: Bool) { reply?(yes); reply = nil }
        deinit { reply?(false) }
    }
}

extension UIViewController {
    /// Whatever is on top of this screen right now, to show something over it
    var topmost: UIViewController {
        var top = self
        while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
        return top
    }
}

// MARK: - The screens

/// 📡 The whole screen: can't reach the site
private final class TroubleView: UIView {
    var onTryAgain: (() -> Void)?
    private(set) var isTrying = false

    private let title = UILabel()
    private let words = UILabel()
    private let button = UIButton(type: .system)

    override class var layerClass: AnyClass { CAGradientLayer.self }

    override init(frame: CGRect) {
        super.init(frame: frame)
        // The site's background (cards.css)
        let gradient = layer as! CAGradientLayer
        gradient.colors = [(20, 31, 87), (34, 52, 143), (74, 102, 216), (111, 136, 230)].map { (r: CGFloat, g: CGFloat, b: CGFloat) in
            UIColor(red: r / 255, green: g / 255, blue: b / 255, alpha: 1).cgColor
        }
        gradient.locations = [0, 0.35, 0.75, 1]

        let picture = UILabel()
        picture.text = "📡"
        picture.font = .systemFont(ofSize: 64)
        picture.isAccessibilityElement = false

        title.font = UIFontMetrics(forTextStyle: .title1).scaledFont(for: .systemFont(ofSize: 28, weight: .bold))
        words.font = .preferredFont(forTextStyle: .body)
        for label in [title, words] {
            label.adjustsFontForContentSizeCategory = true
            label.textColor = .white
            label.textAlignment = .center
            label.numberOfLines = 0
        }

        var look = UIButton.Configuration.filled()
        look.cornerStyle = .capsule
        look.baseBackgroundColor = UIColor(red: 1, green: 0.84, blue: 0, alpha: 1)
        look.baseForegroundColor = UIColor(red: 20 / 255, green: 31 / 255, blue: 87 / 255, alpha: 1)
        look.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 34, bottom: 14, trailing: 34)
        look.imagePadding = 8
        button.configuration = look
        button.addAction(UIAction { [weak self] _ in self?.onTryAgain?() }, for: .touchUpInside)

        let column = UIStackView(arrangedSubviews: [picture, title, words, button])
        column.axis = .vertical
        column.alignment = .center
        column.spacing = 12
        column.setCustomSpacing(26, after: words)
        column.translatesAutoresizingMaskIntoConstraints = false
        addSubview(column)
        NSLayoutConstraint.activate([
            column.centerXAnchor.constraint(equalTo: centerXAnchor),
            column.centerYAnchor.constraint(equalTo: centerYAnchor),
            column.widthAnchor.constraint(lessThanOrEqualToConstant: 420),
            column.leadingAnchor.constraint(greaterThanOrEqualTo: safeAreaLayoutGuide.leadingAnchor, constant: 28),
            column.trailingAnchor.constraint(lessThanOrEqualTo: safeAreaLayoutGuide.trailingAnchor, constant: -28),
        ])
        setButton("Try Again", isBusy: false)
    }

    required init?(coder: NSCoder) { fatalError("Not used from a storyboard") }

    func show(isOnline: Bool) {
        title.text = isOnline ? "Can't reach Game Temple" : "You're offline"
        words.text = isOnline
            ? "Check your internet connection, or try again in a minute."
            : "Game Temple needs the internet. Check your Wi-Fi or cellular data, then try again."
        setButton("Try Again", isBusy: false)
        isTrying = false
        isHidden = false
        UIAccessibility.post(notification: .screenChanged, argument: title)
    }

    func showTrying() {
        isTrying = true
        setButton("Trying…", isBusy: true)
    }

    private func setButton(_ text: String, isBusy: Bool) {
        var look = button.configuration
        look?.title = text
        look?.showsActivityIndicator = isBusy
        button.configuration = look
        button.isUserInteractionEnabled = !isBusy
    }
}

/// 📡 A small note at the top: the internet went off during a game. Taps go through it to the page.
private final class OfflineNote: UIView {
    let text = "📡 No internet. Trying to reconnect…"

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
        backgroundColor = UIColor(white: 0, alpha: 0.85)
        layer.cornerRadius = 18
        let label = UILabel()
        label.text = text
        label.textColor = .white
        label.textAlignment = .center
        label.numberOfLines = 0
        label.font = .preferredFont(forTextStyle: .subheadline)
        label.adjustsFontForContentSizeCategory = true
        label.translatesAutoresizingMaskIntoConstraints = false
        addSubview(label)
        NSLayoutConstraint.activate([
            label.topAnchor.constraint(equalTo: topAnchor, constant: 8),
            label.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -8),
            label.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 16),
            label.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -16),
        ])
    }

    required init?(coder: NSCoder) { fatalError("Not used from a storyboard") }
}

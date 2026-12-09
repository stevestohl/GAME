#if GT_ADS
import UIKit
import WebKit
import GoogleMobileAds

/**
 * 📢 TEST ADS, in the ads test app only (GameTempleAdsTest.xcodeproj, which sets GT_ADS and links Google's SDK).
 * The App Store app (GameTempleCast.xcodeproj) leaves this whole file out, so it has no ads and no ad SDK.
 *
 * A banner under the phone's page while it waits in a lobby. The site marks those screens with
 * data-gt-ad-spot="lobby" (LobbyGameCard.jsx for TV games, TempleWaitingRoom.jsx for phones-only games); a script
 * in the page reports which spot is showing, if any. The banner only shows once Google has sent an ad, and then the
 * page is shortened to end above it, so it never covers the lobby game, the start button or the TV buttons.
 * Never during a round, and never on the TV.
 *
 * Google's SAMPLE banner ID: it only ever serves test ads, and needs no AdMob account. The real IDs come from the
 * LLC's AdMob account, together with the App Privacy answers for ads.
 */
final class LobbyAds: NSObject, WKScriptMessageHandler, BannerViewDelegate {
    /// Google's sample anchored adaptive banner: always a test ad
    private static let bannerUnitID = "ca-app-pub-3940256099942544/2435281174"

    /// Started once, when the first phone screen appears
    private static let startSDK: Void = {
        // The app runs its own sound (the narrator and music play on silent and go over AirPlay to the TV, see
        // AppDelegate): the SDK mustn't change the audio session for its own videos
        MobileAds.shared.audioVideoManager.isAudioSessionApplicationManaged = true
        MobileAds.shared.start()
    }()

    private weak var host: UIViewController?
    private let banner = BannerView()
    /// The banner, and the strip under it down to the bottom of the screen (where the home bar is)
    private let slot = UIView()
    private let slotTop: NSLayoutConstraint
    private let bannerWidth: NSLayoutConstraint
    private let bannerHeight: NSLayoutConstraint
    /// The phone's own layout: the page to the bottom of the screen, the TV buttons in the bottom corner
    private let normalLayout: [NSLayoutConstraint]
    /// With the banner showing: the page and the TV buttons end above it
    private let bannerLayout: [NSLayoutConstraint]

    /// The page is showing a lobby
    private var inLobby = false
    /// Google sent an ad for the current width
    private var hasAd = false
    private var loadedWidth: CGFloat = 0

    init(host: UIViewController, webView: WKWebView, normalLayout: [NSLayoutConstraint], tvButtons: UIView) {
        _ = Self.startSDK
        self.host = host
        self.normalLayout = normalLayout
        let view = host.view!
        slotTop = slot.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)
        bannerWidth = banner.widthAnchor.constraint(equalToConstant: 320)
        bannerHeight = banner.heightAnchor.constraint(equalToConstant: 50)
        bannerLayout = [
            webView.bottomAnchor.constraint(equalTo: slot.topAnchor),
            tvButtons.bottomAnchor.constraint(equalTo: slot.topAnchor, constant: -12),
        ]
        super.init()

        slot.backgroundColor = UIColor(named: "LaunchNavy") ?? .black
        slot.isHidden = true
        slot.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(slot)
        banner.translatesAutoresizingMaskIntoConstraints = false
        slot.addSubview(banner)
        NSLayoutConstraint.activate([
            slotTop,
            slot.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            slot.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            slot.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            banner.topAnchor.constraint(equalTo: slot.topAnchor),
            banner.centerXAnchor.constraint(equalTo: slot.centerXAnchor),
            bannerWidth,
            bannerHeight,
        ])
        view.bringSubviewToFront(tvButtons)

        banner.adUnitID = Self.bannerUnitID
        banner.rootViewController = host
        banner.delegate = self

        webView.configuration.userContentController.add(self, name: "gtAdSpot")
        webView.configuration.userContentController.addUserScript(WKUserScript(source: Self.adSpotScript, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
    }

    /// The phone's screen changed size (turned sideways, an iPad window resized): a banner is made for one width
    func layoutChanged() {
        guard inLobby, abs(availableWidth - loadedWidth) > 1 else { return }
        loadAd()
    }

    private var availableWidth: CGFloat {
        guard let view = host?.view else { return 0 }
        return view.bounds.inset(by: view.safeAreaInsets).width
    }

    private func loadAd() {
        let width = availableWidth
        guard width > 0 else { return }
        loadedWidth = width
        hasAd = false
        let size = currentOrientationAnchoredAdaptiveBanner(width: width)
        banner.adSize = size
        bannerWidth.constant = size.size.width
        bannerHeight.constant = size.size.height
        slotTop.constant = -size.size.height
        update()
        banner.load(Request())
    }

    private func update() {
        let show = inLobby && hasAd
        guard show == slot.isHidden, let view = host?.view else { return }
        castNote(show ? "Ads: banner shown in the lobby" : "Ads: banner hidden")
        if show {
            NSLayoutConstraint.deactivate(normalLayout)
            NSLayoutConstraint.activate(bannerLayout)
        } else {
            NSLayoutConstraint.deactivate(bannerLayout)
            NSLayoutConstraint.activate(normalLayout)
        }
        slot.isHidden = !show
        UIView.animate(withDuration: 0.25) { view.layoutIfNeeded() }
    }

    // MARK: - The page says which ad spot is showing ("lobby", or "" for none)

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let spot = message.body as? String else { return }
        let lobby = spot == "lobby"
        guard lobby != inLobby else { return }
        inLobby = lobby
        // Ask for an ad on the way into a lobby; the first one stays (Google refreshes it) until the width changes
        if lobby, !hasAd || abs(availableWidth - loadedWidth) > 1 {
            loadAd()
        } else {
            update()
        }
    }

    /// The first element marked with data-gt-ad-spot, checked whenever the page changes (at most once a frame)
    private static let adSpotScript = """
        (() => {
            let last = null;
            const report = () => {
                const marked = document.querySelector('[data-gt-ad-spot]');
                const spot = marked ? marked.getAttribute('data-gt-ad-spot') : '';
                if (spot === last) return;
                last = spot;
                window.webkit.messageHandlers.gtAdSpot.postMessage(spot);
            };
            let queued = false;
            const queue = () => {
                if (queued) return;
                queued = true;
                requestAnimationFrame(() => { queued = false; report(); });
            };
            new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-gt-ad-spot'] });
            report();
        })();
        """

    // MARK: - BannerViewDelegate

    func bannerViewDidReceiveAd(_ bannerView: BannerView) {
        hasAd = true
        update()
    }

    func bannerView(_ bannerView: BannerView, didFailToReceiveAdWithError error: Error) {
        castNote("Ads: no banner (\(error.localizedDescription))")
        hasAd = false
        update()
    }
}
#endif

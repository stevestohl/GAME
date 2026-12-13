import UIKit
import GoogleCast

/**
 * 📺 "Play on TV": shown when a game starts and no TV is connected yet. Someone using the app wants the game on
 * their TV, so this fills the screen with the two ways to get it there, and waits:
 * - Apple TV or a TV with AirPlay: apps can't switch Screen Mirroring on, so it shows how (with a picture of the
 *   button to tap).
 * - A Chromecast or Google TV: the ones on the Wi-Fi are listed as they turn up, and one tap casts (CastTV.swift).
 * The moment the TV connects, it says so and gets out of the way, and the game moves over by itself. People without
 * a TV can keep playing the old way on this phone. The way the TV last connected comes first.
 *
 * It covers the whole screen on purpose: behind it, the game's TV page asks for the phone to be turned sideways,
 * which is the other way of playing, and seeing both at once was confusing. So it has its own ‹ Back at the top, for
 * whoever started the wrong game: the site's nav bar is underneath.
 */
final class ConnectTVViewController: UIViewController {
    var onUsePhone: (() -> Void)?
    /// ‹ Back: leave the game, back to where it was started
    var onBack: (() -> Void)?

    private let spinner = UIActivityIndicatorView(style: .medium)
    private let status = UILabel()
    private var usePhone: UIButton?
    private var back: UIButton?
    private var isConnected = false

    /// The Chromecasts found so far, a button each (or how the search is going)
    private let chromecasts = UIStackView()
    /// Still nothing a while after starting to look: a hint about the Wi-Fi and the Local Network switch
    private var noneFound = false
    private var noneFoundCheck: DispatchWorkItem?
    /// The Chromecast last tapped, to name it if it doesn't connect
    private var picked: String?

    /// The site's light blue (gt-blue-200 in cards.css): the softer words
    private static let softBlue = UIColor(red: 0xB9 / 255, green: 0xC7 / 255, blue: 0xF6 / 255, alpha: 1)

    override func viewDidLoad() {
        super.viewDidLoad()
        // The site's navy, so it looks like part of the game; dark, so the text is light and the picture fits in
        overrideUserInterfaceStyle = .dark
        view.backgroundColor = UIColor(named: "LaunchNavy") ?? .black
        // It covers the phone's screen without replacing it (see PhoneViewController.showConnectGuide):
        // VoiceOver stays on the guide, not the page underneath
        view.accessibilityViewIsModal = true

        let title = UILabel()
        title.text = "📺 Play on TV"
        title.font = .systemFont(ofSize: 32, weight: .bold)
        title.adjustsFontForContentSizeCategory = true
        title.numberOfLines = 0
        title.accessibilityTraits = .header

        let subtitle = label("Put the game on your TV. It goes on the big screen, and your \(deviceWord) stays your controller.", style: .body)
        subtitle.textColor = .secondaryLabel

        spinner.startAnimating()
        status.text = "Waiting for your TV…"
        status.font = .preferredFont(forTextStyle: .headline)
        status.adjustsFontForContentSizeCategory = true
        status.numberOfLines = 0
        let waiting = UIStackView(arrangedSubviews: [spinner, status])
        waiting.spacing = 10

        // The way the TV connected last time first: most people have one or the other
        let castFirst = UserDefaults.standard.string(forKey: CastCoordinator.lastTVKey) == "chromecast"
        let ways = castFirst ? [chromecastWay(), airPlayWay()] : [airPlayWay(), chromecastWay()]

        let column = UIStackView(arrangedSubviews: [title, subtitle] + ways + [waiting])
        column.axis = .vertical
        column.alignment = .fill
        column.spacing = 30
        column.setCustomSpacing(8, after: title)
        column.translatesAutoresizingMaskIntoConstraints = false

        // ‹ Back, top left, where a back button usually is
        var backLook = UIButton.Configuration.plain()
        backLook.title = "Back"
        backLook.image = UIImage(systemName: "chevron.backward", withConfiguration: UIImage.SymbolConfiguration(weight: .semibold))
        backLook.imagePadding = 4
        backLook.baseForegroundColor = .white
        backLook.contentInsets = NSDirectionalEdgeInsets(top: 10, leading: 12, bottom: 10, trailing: 12)
        let back = UIButton(configuration: backLook)
        back.accessibilityLabel = "Back"
        back.accessibilityHint = "Leaves this game"
        back.addAction(UIAction { [weak self] _ in self?.onBack?() }, for: .touchUpInside)
        back.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(back)
        self.back = back

        // Scrolls on small phones and with big text; the way out stays at the bottom
        let scroll = UIScrollView()
        scroll.alwaysBounceVertical = false
        scroll.translatesAutoresizingMaskIntoConstraints = false
        scroll.addSubview(column)
        view.addSubview(scroll)

        var look = UIButton.Configuration.gray()
        look.title = "No TV? Show the game on this \(deviceWord)"
        look.baseForegroundColor = .white
        look.cornerStyle = .capsule
        look.contentInsets = NSDirectionalEdgeInsets(top: 12, leading: 20, bottom: 12, trailing: 20)
        let usePhone = UIButton(configuration: look)
        usePhone.addAction(UIAction { [weak self] _ in self?.onUsePhone?() }, for: .touchUpInside)
        usePhone.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(usePhone)
        self.usePhone = usePhone

        let content = scroll.contentLayoutGuide
        let fillWidth = column.widthAnchor.constraint(equalTo: content.widthAnchor, constant: -48)
        fillWidth.priority = .defaultHigh
        NSLayoutConstraint.activate([
            back.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 4),
            back.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 4),

            scroll.topAnchor.constraint(equalTo: back.bottomAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            scroll.bottomAnchor.constraint(equalTo: usePhone.topAnchor, constant: -8),

            column.topAnchor.constraint(equalTo: content.topAnchor, constant: 4),
            column.bottomAnchor.constraint(equalTo: content.bottomAnchor, constant: -16),
            // As wide as the screen on a phone; on an iPad (or a phone turned sideways), a column down the middle,
            // so the lines don't run all the way across
            content.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor),
            column.centerXAnchor.constraint(equalTo: content.centerXAnchor),
            column.widthAnchor.constraint(lessThanOrEqualTo: content.widthAnchor, constant: -48),
            column.widthAnchor.constraint(lessThanOrEqualToConstant: 560),
            fillWidth,

            usePhone.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            usePhone.leadingAnchor.constraint(greaterThanOrEqualTo: view.leadingAnchor, constant: 16),
            usePhone.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -12),
        ])
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        Chromecasts.shared.onListChanged = { [weak self] in self?.showChromecasts() }
        // Looked before, so iOS has already asked about the Local Network: look straight away
        if Chromecasts.shared.hasLooked { lookForChromecasts() } else { showChromecasts() }
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        noneFoundCheck?.cancel()
        Chromecasts.shared.onListChanged = nil
        Chromecasts.shared.stopLooking()
    }

    // MARK: - What's happening

    /// A Chromecast was picked: it takes a few seconds to open the game
    func showConnecting(to name: String) {
        loadViewIfNeeded()
        guard !isConnected else { return }
        status.text = "Connecting to \(name)…"
    }

    /// Casting didn't get going: say so, and wait again
    func showCastDidNotStart() {
        loadViewIfNeeded()
        guard !isConnected else { return }
        status.text = picked.map { "Couldn't connect to \($0). Try again, or another way." } ?? "Waiting for your TV…"
        picked = nil
    }

    /// The TV is on: say so for a moment, then close
    func showConnected(then close: @escaping () -> Void) {
        loadViewIfNeeded()
        isConnected = true
        spinner.stopAnimating()
        spinner.isHidden = true
        status.text = "✅ Connected! Starting on your TV…"
        usePhone?.isHidden = true
        back?.isHidden = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.9, execute: close)
    }

    // MARK: - Apple TV or AirPlay

    private func airPlayWay() -> UIView {
        let picture = UIImageView(image: UIImage(named: "ScreenMirroringButton"))
        picture.contentMode = .scaleAspectFit
        picture.layer.cornerRadius = 22
        picture.layer.masksToBounds = true
        picture.layer.borderColor = UIColor.white.withAlphaComponent(0.25).cgColor
        picture.layer.borderWidth = 1
        picture.isAccessibilityElement = true
        picture.accessibilityLabel = "Control Center, with the Screen Mirroring button outlined. It shows two overlapping rectangles."
        picture.translatesAutoresizingMaskIntoConstraints = false
        let pictureSize = picture.image?.size ?? CGSize(width: 1, height: 1)
        NSLayoutConstraint.activate([
            picture.widthAnchor.constraint(equalToConstant: 210),
            picture.heightAnchor.constraint(equalTo: picture.widthAnchor, multiplier: pictureSize.height / pictureSize.width),
        ])
        // Lined up with the step's words, under its number
        let pictureRow = UIStackView(arrangedSubviews: [picture, UIView()])
        pictureRow.isLayoutMarginsRelativeArrangement = true
        pictureRow.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 42, bottom: 0, trailing: 0)

        let works = label("Works with Apple TV and TVs with AirPlay, like many Samsung, LG, Sony, Vizio and Roku TVs.", style: .footnote)
        works.textColor = .secondaryLabel

        let steps = UIStackView(arrangedSubviews: [
            heading("Apple TV or AirPlay"),
            step(1, "Swipe down from the top-right corner of your screen to open Control Center."),
            step(2, "Tap the Screen Mirroring button. It looks like this:"),
            pictureRow,
            step(3, "Pick your TV from the list. The game moves over by itself."),
            works,
        ])
        steps.axis = .vertical
        steps.spacing = 18
        steps.setCustomSpacing(12, after: steps.arrangedSubviews[0])
        steps.setCustomSpacing(12, after: steps.arrangedSubviews[2])
        steps.setCustomSpacing(12, after: steps.arrangedSubviews[4])
        return steps
    }

    // MARK: - Chromecast or Google TV

    private func chromecastWay() -> UIView {
        chromecasts.axis = .vertical
        chromecasts.spacing = 8
        let works = label("Works with Chromecast, Google TV, and TVs with Chromecast built in.", style: .footnote)
        works.textColor = .secondaryLabel
        let way = UIStackView(arrangedSubviews: [heading("Chromecast or Google TV"), chromecasts, works])
        way.axis = .vertical
        way.spacing = 12
        return way
    }

    /// Looks for Chromecasts on the Wi-Fi while this is up (the first time, iOS asks about the Local Network)
    private func lookForChromecasts() {
        Chromecasts.shared.startLooking()
        noneFound = false
        noneFoundCheck?.cancel()
        let check = DispatchWorkItem { [weak self] in
            guard let self else { return }
            self.noneFound = true
            self.showChromecasts()
        }
        noneFoundCheck = check
        DispatchQueue.main.asyncAfter(deadline: .now() + 12, execute: check)
        showChromecasts()
    }

    /// The Chromecasts found so far, one button each, or how the search is going
    private func showChromecasts() {
        chromecasts.arrangedSubviews.forEach { $0.removeFromSuperview() }
        guard Chromecasts.shared.hasLooked else {
            // Not looked yet: a tap starts it, and iOS asks about the Local Network then
            chromecasts.addArrangedSubview(choice("Look for a Chromecast", symbol: "magnifyingglass") { [weak self] in
                self?.lookForChromecasts()
            })
            let why = label("Your \(deviceWord) will ask to find devices on your Wi-Fi. Tap Allow.", style: .footnote)
            why.textColor = Self.softBlue
            chromecasts.addArrangedSubview(why)
            return
        }
        let devices = Chromecasts.shared.devices
        for device in devices {
            let name = device.friendlyName ?? "Chromecast"
            let button = choice(name, symbol: "tv") { [weak self] in
                self?.picked = name
                self?.showConnecting(to: name)
                Chromecasts.shared.cast(to: device)
            }
            button.accessibilityLabel = "Cast to \(name)"
            chromecasts.addArrangedSubview(button)
        }
        guard devices.isEmpty else { return }
        let looking = UIActivityIndicatorView(style: .medium)
        looking.color = Self.softBlue
        looking.startAnimating()
        let words = label("Looking on this Wi-Fi…", style: .subheadline)
        words.textColor = Self.softBlue
        let row = UIStackView(arrangedSubviews: [looking, words])
        row.spacing = 10
        chromecasts.addArrangedSubview(row)
        if noneFound {
            let hint = label("None found yet. Check that your \(deviceWord) is on the same Wi-Fi as the TV, and that Game Temple can find devices: Settings › Privacy & Security › Local Network.", style: .footnote)
            hint.textColor = Self.softBlue
            chromecasts.addArrangedSubview(hint)
        }
    }

    // MARK: - Parts

    private func label(_ text: String, style: UIFont.TextStyle) -> UILabel {
        let label = UILabel()
        label.text = text
        label.numberOfLines = 0
        label.font = .preferredFont(forTextStyle: style)
        label.adjustsFontForContentSizeCategory = true
        return label
    }

    /// Small capitals over each way, like the website's card headings
    private func heading(_ text: String) -> UILabel {
        let label = UILabel()
        label.attributedText = NSAttributedString(string: text.uppercased(), attributes: [
            .kern: 1.2,
            .font: UIFontMetrics(forTextStyle: .footnote).scaledFont(for: .systemFont(ofSize: 13, weight: .bold)),
            .foregroundColor: UIColor(red: 0x93 / 255, green: 0xA7 / 255, blue: 0xF0 / 255, alpha: 1),
        ])
        label.adjustsFontForContentSizeCategory = true
        label.numberOfLines = 0
        label.accessibilityLabel = text
        label.accessibilityTraits = .header
        return label
    }

    /// A big white button, like a choice on the website's cards
    private func choice(_ title: String, symbol: String, tap: @escaping () -> Void) -> UIButton {
        var look = UIButton.Configuration.filled()
        look.title = title
        look.image = UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(weight: .semibold))
        look.imagePadding = 10
        look.baseBackgroundColor = .white
        look.baseForegroundColor = UIColor(red: 0x22 / 255, green: 0x34 / 255, blue: 0x8F / 255, alpha: 1)
        look.cornerStyle = .large
        look.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16)
        look.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { words in
            var words = words
            words.font = UIFontMetrics(forTextStyle: .body).scaledFont(for: .systemFont(ofSize: 17, weight: .bold))
            return words
        }
        let button = UIButton(configuration: look)
        button.contentHorizontalAlignment = .leading
        button.addAction(UIAction { _ in tap() }, for: .touchUpInside)
        button.heightAnchor.constraint(greaterThanOrEqualToConstant: 52).isActive = true
        return button
    }

    private func step(_ number: Int, _ text: String) -> UIView {
        let badge = UILabel()
        badge.text = "\(number)"
        badge.font = .systemFont(ofSize: 17, weight: .bold)
        badge.textColor = .white
        badge.textAlignment = .center
        badge.backgroundColor = .systemBlue
        badge.layer.cornerRadius = 15
        badge.layer.masksToBounds = true
        badge.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([badge.widthAnchor.constraint(equalToConstant: 30), badge.heightAnchor.constraint(equalToConstant: 30)])

        let words = label(text, style: .body)

        let row = UIStackView(arrangedSubviews: [badge, words])
        row.spacing = 12
        row.alignment = .center
        return row
    }
}

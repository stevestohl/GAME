import UIKit

/**
 * 📺 "Play on TV": shown when a game starts and no TV is connected yet. Someone using the app wants the game on
 * their TV, and apps can't switch Screen Mirroring on, so this fills the screen with how to do it (with a picture
 * of the button to tap) and waits. The moment the TV connects, it says so and gets out of the way, and the game
 * moves over by itself. People without a TV can keep playing the old way on this phone.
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

        let subtitle = label("Mirror your \(deviceWord) to your TV. The game goes on the big screen, and your \(deviceWord) stays your controller.", style: .body)
        subtitle.textColor = .secondaryLabel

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

        let steps = UIStackView(arrangedSubviews: [
            step(1, "Swipe down from the top-right corner of your screen to open Control Center."),
            step(2, "Tap the Screen Mirroring button. It looks like this:"),
            pictureRow,
            step(3, "Pick your TV from the list. The game moves over by itself."),
        ])
        steps.axis = .vertical
        steps.spacing = 18
        steps.setCustomSpacing(12, after: steps.arrangedSubviews[1])

        spinner.startAnimating()
        status.text = "Waiting for your TV…"
        status.font = .preferredFont(forTextStyle: .headline)
        status.adjustsFontForContentSizeCategory = true
        status.numberOfLines = 0
        let waiting = UIStackView(arrangedSubviews: [spinner, status])
        waiting.spacing = 10

        let works = label("Works with Apple TV and TVs with AirPlay, like many Samsung, LG, Sony, Vizio and Roku TVs.", style: .footnote)
        works.textColor = .secondaryLabel

        let column = UIStackView(arrangedSubviews: [title, subtitle, steps, waiting, works])
        column.axis = .vertical
        column.alignment = .fill
        column.spacing = 26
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

    /// The TV is on: say so for a moment, then close
    func showConnected(then close: @escaping () -> Void) {
        loadViewIfNeeded()
        spinner.stopAnimating()
        spinner.isHidden = true
        status.text = "✅ Connected! Starting on your TV…"
        usePhone?.isHidden = true
        back?.isHidden = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.9, execute: close)
    }

    private func label(_ text: String, style: UIFont.TextStyle) -> UILabel {
        let label = UILabel()
        label.text = text
        label.numberOfLines = 0
        label.font = .preferredFont(forTextStyle: style)
        label.adjustsFontForContentSizeCategory = true
        return label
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

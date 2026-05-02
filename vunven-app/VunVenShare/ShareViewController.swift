import UIKit
import Social
import UniformTypeIdentifiers
import UserNotifications

private enum ShareExtensionConfig {
    static let apiBaseURL = "https://api.vunven.vn/api/v1"
    static let platform = "ios"
    static let brandId = "vunven"
    static let sourceApp = "vunven-ios-share"
    static let appName = "Vun Vén"
    static let logoAssetName = "LogoVunVen"
    static let appGroupID = "group.com.vunven.shared"
    static let accessTokenKey = "shared.accessToken"
    static let refreshTokenKey = "shared.refreshToken"
    static let handoffURLString = "vunven://"
    static let notificationIdentifier = "vunven.share.pending-url"
    static let notificationPendingURLKey = "pendingURL"
}

final class ShareViewController: UIViewController {

    private let containerView = UIView()
    private let contentStack = UIStackView()
    private let logoImageView = UIImageView()
    private let titleLabel = UILabel()
    private let originalLinkTitleLabel = UILabel()
    private let originalLinkLabel = UILabel()
    private let cashbackLinkTitleLabel = UILabel()
    private let cashbackLinkPillView = UIView()
    private let cashbackLinkIconView = UIImageView()
    private let cashbackLinkLabel = UILabel()
    private let cashbackLinkArrowView = UIImageView()
    private let notificationGuideView = UIView()
    private let notificationGuideIconView = UIImageView()
    private let notificationGuideTitleLabel = UILabel()
    private let notificationGuideBodyLabel = UILabel()
    private let productRow = UIStackView()
    private let productImageView = UIImageView()
    private let productInfoStack = UIStackView()
    private let productLabel = UILabel()
    private let priceRow = UIStackView()
    private let currentPriceLabel = UILabel()
    private let originalPriceLabel = UILabel()
    private let discountBadgeLabel = UILabel()
    private let soldLabel = UILabel()
    private let metricsStack = UIStackView()
    private let currentMetricView = PriceMetricView()
    private let lowMetricView = PriceMetricView()
    private let highMetricView = PriceMetricView()
    private let changeMetricView = PriceMetricView()
    private let chartStatusLabel = UILabel()
    private let chartView = PriceSparklineView()
    private let footerLabel = UILabel()
    private let countdownLabel = UILabel()
    private let spinner = UIActivityIndicatorView(style: .medium)
    private let spinnerWrap = UIView()
    private let closeButton = UIButton(type: .system)

    private var originalURLString = ""
    private var generatedLinkString = ""
    private var countdownTimer: Timer?
    private var productImageTask: URLSessionDataTask?

    override func viewDidLoad() {
        super.viewDidLoad()
        setupUI()
        extractURL()
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        countdownTimer?.invalidate()
        productImageTask?.cancel()
    }

    private func setupUI() {
        view.backgroundColor = UIColor.black.withAlphaComponent(0.18)

        containerView.backgroundColor = .systemBackground
        containerView.layer.cornerRadius = 18
        containerView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(containerView)

        contentStack.axis = .vertical
        contentStack.spacing = 10
        contentStack.translatesAutoresizingMaskIntoConstraints = false
        containerView.addSubview(contentStack)

        logoImageView.image = UIImage(named: ShareExtensionConfig.logoAssetName)
        logoImageView.contentMode = .scaleAspectFit
        logoImageView.translatesAutoresizingMaskIntoConstraints = false

        let logoWrap = UIView()
        logoWrap.translatesAutoresizingMaskIntoConstraints = false
        logoWrap.addSubview(logoImageView)
        NSLayoutConstraint.activate([
            logoImageView.topAnchor.constraint(equalTo: logoWrap.topAnchor),
            logoImageView.centerXAnchor.constraint(equalTo: logoWrap.centerXAnchor),
            logoImageView.widthAnchor.constraint(equalToConstant: 64),
            logoImageView.heightAnchor.constraint(equalToConstant: 22),
            logoWrap.heightAnchor.constraint(equalToConstant: 22),
        ])
        contentStack.addArrangedSubview(logoWrap)

        titleLabel.text = "Đang xử lý link Shopee"
        titleLabel.font = .systemFont(ofSize: 14, weight: .semibold)
        titleLabel.textAlignment = .center
        contentStack.addArrangedSubview(titleLabel)

        originalLinkLabel.numberOfLines = 1
        originalLinkLabel.adjustsFontSizeToFitWidth = true
        contentStack.addArrangedSubview(makeLinkBlock(title: originalLinkTitleLabel, value: originalLinkLabel))

        cashbackLinkTitleLabel.text = "Link nhận hạt gạo"
        cashbackLinkTitleLabel.font = .systemFont(ofSize: 10, weight: .semibold)
        cashbackLinkTitleLabel.textColor = .secondaryLabel
        contentStack.addArrangedSubview(cashbackLinkTitleLabel)

        cashbackLinkPillView.backgroundColor = UIColor.systemOrange.withAlphaComponent(0.10)
        cashbackLinkPillView.layer.cornerRadius = 12
        cashbackLinkPillView.isUserInteractionEnabled = false
        cashbackLinkPillView.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(cashbackLinkTapped)))

        cashbackLinkIconView.image = UIImage(systemName: "cart.fill")
        cashbackLinkIconView.tintColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 1)
        cashbackLinkIconView.translatesAutoresizingMaskIntoConstraints = false
        cashbackLinkPillView.addSubview(cashbackLinkIconView)

        cashbackLinkLabel.font = .systemFont(ofSize: 13, weight: .semibold)
        cashbackLinkLabel.numberOfLines = 1
        cashbackLinkLabel.adjustsFontSizeToFitWidth = true
        cashbackLinkLabel.minimumScaleFactor = 0.75
        cashbackLinkLabel.textColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 1)
        cashbackLinkLabel.translatesAutoresizingMaskIntoConstraints = false
        cashbackLinkPillView.addSubview(cashbackLinkLabel)

        cashbackLinkArrowView.image = UIImage(systemName: "arrow.up.right")
        cashbackLinkArrowView.tintColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 1)
        cashbackLinkArrowView.translatesAutoresizingMaskIntoConstraints = false
        cashbackLinkPillView.addSubview(cashbackLinkArrowView)

        NSLayoutConstraint.activate([
            cashbackLinkPillView.heightAnchor.constraint(equalToConstant: 44),
            cashbackLinkIconView.leadingAnchor.constraint(equalTo: cashbackLinkPillView.leadingAnchor, constant: 14),
            cashbackLinkIconView.centerYAnchor.constraint(equalTo: cashbackLinkPillView.centerYAnchor),
            cashbackLinkIconView.widthAnchor.constraint(equalToConstant: 16),
            cashbackLinkIconView.heightAnchor.constraint(equalToConstant: 16),
            cashbackLinkArrowView.trailingAnchor.constraint(equalTo: cashbackLinkPillView.trailingAnchor, constant: -14),
            cashbackLinkArrowView.centerYAnchor.constraint(equalTo: cashbackLinkPillView.centerYAnchor),
            cashbackLinkArrowView.widthAnchor.constraint(equalToConstant: 14),
            cashbackLinkArrowView.heightAnchor.constraint(equalToConstant: 14),
            cashbackLinkLabel.leadingAnchor.constraint(equalTo: cashbackLinkIconView.trailingAnchor, constant: 10),
            cashbackLinkLabel.trailingAnchor.constraint(equalTo: cashbackLinkArrowView.leadingAnchor, constant: -10),
            cashbackLinkLabel.centerYAnchor.constraint(equalTo: cashbackLinkPillView.centerYAnchor),
        ])
        contentStack.addArrangedSubview(cashbackLinkPillView)

        notificationGuideView.backgroundColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 0.10)
        notificationGuideView.layer.cornerRadius = 16
        notificationGuideView.layer.borderColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 0.16).cgColor
        notificationGuideView.layer.borderWidth = 1
        notificationGuideView.isHidden = true

        notificationGuideIconView.image = UIImage(systemName: "bell.badge.fill")
        notificationGuideIconView.tintColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 1)
        notificationGuideIconView.translatesAutoresizingMaskIntoConstraints = false
        notificationGuideView.addSubview(notificationGuideIconView)

        notificationGuideTitleLabel.text = "Hãy bấm vào thông báo \(ShareExtensionConfig.appName)"
        notificationGuideTitleLabel.font = .systemFont(ofSize: 13, weight: .bold)
        notificationGuideTitleLabel.textColor = .label
        notificationGuideTitleLabel.numberOfLines = 2
        notificationGuideTitleLabel.translatesAutoresizingMaskIntoConstraints = false
        notificationGuideView.addSubview(notificationGuideTitleLabel)

        notificationGuideBodyLabel.text = "App sẽ tạo link nhận hạt gạo, dựng biểu đồ giá và tự chuyển bạn sang Shopee."
        notificationGuideBodyLabel.font = .systemFont(ofSize: 11, weight: .medium)
        notificationGuideBodyLabel.textColor = .secondaryLabel
        notificationGuideBodyLabel.numberOfLines = 3
        notificationGuideBodyLabel.translatesAutoresizingMaskIntoConstraints = false
        notificationGuideView.addSubview(notificationGuideBodyLabel)

        NSLayoutConstraint.activate([
            notificationGuideIconView.leadingAnchor.constraint(equalTo: notificationGuideView.leadingAnchor, constant: 14),
            notificationGuideIconView.topAnchor.constraint(equalTo: notificationGuideView.topAnchor, constant: 16),
            notificationGuideIconView.widthAnchor.constraint(equalToConstant: 22),
            notificationGuideIconView.heightAnchor.constraint(equalToConstant: 22),
            notificationGuideTitleLabel.leadingAnchor.constraint(equalTo: notificationGuideIconView.trailingAnchor, constant: 12),
            notificationGuideTitleLabel.trailingAnchor.constraint(equalTo: notificationGuideView.trailingAnchor, constant: -14),
            notificationGuideTitleLabel.topAnchor.constraint(equalTo: notificationGuideView.topAnchor, constant: 13),
            notificationGuideBodyLabel.leadingAnchor.constraint(equalTo: notificationGuideTitleLabel.leadingAnchor),
            notificationGuideBodyLabel.trailingAnchor.constraint(equalTo: notificationGuideTitleLabel.trailingAnchor),
            notificationGuideBodyLabel.topAnchor.constraint(equalTo: notificationGuideTitleLabel.bottomAnchor, constant: 4),
            notificationGuideBodyLabel.bottomAnchor.constraint(equalTo: notificationGuideView.bottomAnchor, constant: -13),
        ])
        contentStack.addArrangedSubview(notificationGuideView)

        productRow.axis = .horizontal
        productRow.spacing = 12
        productRow.alignment = .top
        productRow.isHidden = true

        productImageView.backgroundColor = UIColor.secondarySystemBackground
        productImageView.layer.cornerRadius = 12
        productImageView.clipsToBounds = true
        productImageView.contentMode = .scaleAspectFill
        productImageView.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            productImageView.widthAnchor.constraint(equalToConstant: 56),
            productImageView.heightAnchor.constraint(equalToConstant: 56),
        ])
        productRow.addArrangedSubview(productImageView)

        productInfoStack.axis = .vertical
        productInfoStack.spacing = 4

        productLabel.font = .systemFont(ofSize: 13, weight: .semibold)
        productLabel.textColor = .label
        productLabel.numberOfLines = 2
        productInfoStack.addArrangedSubview(productLabel)

        priceRow.axis = .horizontal
        priceRow.spacing = 8
        priceRow.alignment = .center

        currentPriceLabel.font = .systemFont(ofSize: 15, weight: .bold)
        currentPriceLabel.textColor = UIColor(red: 1.0, green: 0.34, blue: 0.26, alpha: 1)
        priceRow.addArrangedSubview(currentPriceLabel)

        originalPriceLabel.font = .systemFont(ofSize: 11, weight: .medium)
        originalPriceLabel.textColor = .secondaryLabel
        priceRow.addArrangedSubview(originalPriceLabel)

        discountBadgeLabel.font = .systemFont(ofSize: 10, weight: .bold)
        discountBadgeLabel.textColor = .white
        discountBadgeLabel.backgroundColor = UIColor.systemRed
        discountBadgeLabel.layer.cornerRadius = 6
        discountBadgeLabel.clipsToBounds = true
        discountBadgeLabel.textAlignment = .center
        priceRow.addArrangedSubview(discountBadgeLabel)

        let priceSpacer = UIView()
        priceSpacer.setContentHuggingPriority(.defaultLow, for: .horizontal)
        priceRow.addArrangedSubview(priceSpacer)

        productInfoStack.addArrangedSubview(priceRow)

        soldLabel.font = .systemFont(ofSize: 11, weight: .medium)
        soldLabel.textColor = .secondaryLabel
        productInfoStack.addArrangedSubview(soldLabel)

        productRow.addArrangedSubview(productInfoStack)
        contentStack.addArrangedSubview(productRow)

        spinner.hidesWhenStopped = true
        spinnerWrap.translatesAutoresizingMaskIntoConstraints = false
        spinnerWrap.addSubview(spinner)
        spinner.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            spinner.centerXAnchor.constraint(equalTo: spinnerWrap.centerXAnchor),
            spinner.topAnchor.constraint(equalTo: spinnerWrap.topAnchor),
            spinner.bottomAnchor.constraint(equalTo: spinnerWrap.bottomAnchor),
            spinnerWrap.heightAnchor.constraint(equalToConstant: 20),
        ])
        contentStack.addArrangedSubview(spinnerWrap)

        metricsStack.axis = .horizontal
        metricsStack.spacing = 8
        metricsStack.distribution = .fillEqually
        metricsStack.addArrangedSubview(currentMetricView)
        metricsStack.addArrangedSubview(lowMetricView)
        metricsStack.addArrangedSubview(highMetricView)
        metricsStack.addArrangedSubview(changeMetricView)
        contentStack.addArrangedSubview(metricsStack)

        currentMetricView.configure(title: "HIỆN TẠI", value: "--", subtitle: nil, accent: UIColor.systemGray, background: UIColor.secondarySystemBackground)
        lowMetricView.configure(title: "THẤP", value: "--", subtitle: nil, accent: UIColor.systemGreen, background: UIColor.systemGreen.withAlphaComponent(0.08))
        highMetricView.configure(title: "CAO", value: "--", subtitle: nil, accent: UIColor.systemOrange, background: UIColor.systemOrange.withAlphaComponent(0.08))
        changeMetricView.configure(title: "BIẾN", value: "--", subtitle: nil, accent: UIColor.systemYellow, background: UIColor.systemYellow.withAlphaComponent(0.12))

        chartStatusLabel.font = .systemFont(ofSize: 11, weight: .medium)
        chartStatusLabel.textColor = .secondaryLabel
        chartStatusLabel.text = "Đang lấy dữ liệu giá..."
        contentStack.addArrangedSubview(chartStatusLabel)

        chartView.translatesAutoresizingMaskIntoConstraints = false
        chartView.heightAnchor.constraint(equalToConstant: 168).isActive = true
        contentStack.addArrangedSubview(chartView)

        footerLabel.font = .systemFont(ofSize: 9, weight: .medium)
        footerLabel.textColor = .secondaryLabel
        footerLabel.textAlignment = .center
        footerLabel.text = "Nguồn: vunven.vn  •  Chỉ mang tính tham khảo"
        contentStack.addArrangedSubview(footerLabel)

        countdownLabel.font = .systemFont(ofSize: 12, weight: .bold)
        countdownLabel.textColor = UIColor(red: 234/255, green: 88/255, blue: 12/255, alpha: 1)
        countdownLabel.textAlignment = .center
        countdownLabel.isHidden = true
        contentStack.addArrangedSubview(countdownLabel)

        closeButton.setTitle("Đóng", for: .normal)
        closeButton.setTitleColor(.secondaryLabel, for: .normal)
        closeButton.titleLabel?.font = .systemFont(ofSize: 13, weight: .medium)
        closeButton.addTarget(self, action: #selector(closeTapped), for: .touchUpInside)
        closeButton.isHidden = true
        contentStack.addArrangedSubview(closeButton)

        NSLayoutConstraint.activate([
            containerView.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            containerView.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            containerView.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 22),
            containerView.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -22),

            contentStack.topAnchor.constraint(equalTo: containerView.topAnchor, constant: 16),
            contentStack.leadingAnchor.constraint(equalTo: containerView.leadingAnchor, constant: 16),
            contentStack.trailingAnchor.constraint(equalTo: containerView.trailingAnchor, constant: -16),
            contentStack.bottomAnchor.constraint(equalTo: containerView.bottomAnchor, constant: -16),
        ])
    }

    private func makeLinkBlock(title: UILabel, value: UILabel) -> UIView {
        let wrapper = UIView()
        let stack = UIStackView(arrangedSubviews: [title, value])
        stack.axis = .vertical
        stack.spacing = 4
        stack.translatesAutoresizingMaskIntoConstraints = false
        wrapper.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: wrapper.topAnchor),
            stack.leadingAnchor.constraint(equalTo: wrapper.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: wrapper.trailingAnchor),
            stack.bottomAnchor.constraint(equalTo: wrapper.bottomAnchor),
        ])

        title.font = .systemFont(ofSize: 11, weight: .semibold)
        title.textColor = .secondaryLabel
        value.font = .systemFont(ofSize: 11, weight: .medium)
        value.numberOfLines = 1
        return wrapper
    }

    private func extractURL() {
        guard let items = extensionContext?.inputItems as? [NSExtensionItem] else {
            showError("Không tìm thấy link cần chia sẻ.")
            return
        }

        for item in items {
            for provider in item.attachments ?? [] {
                if !provider.registeredTypeIdentifiers.isEmpty
                    || provider.hasItemConformingToTypeIdentifier(UTType.url.identifier)
                    || provider.hasItemConformingToTypeIdentifier(UTType.text.identifier)
                    || provider.hasItemConformingToTypeIdentifier(UTType.data.identifier) {
                    loadSharedURL(from: provider)
                    return
                }
            }
        }

        showError("Không tìm thấy URL hợp lệ.")
    }

    private func loadSharedURL(from provider: NSItemProvider) {
        if provider.canLoadObject(ofClass: NSURL.self) {
            provider.loadObject(ofClass: NSURL.self) { [weak self] item, _ in
                DispatchQueue.main.async {
                    if let url = item as? URL {
                        self?.processURL(url.absoluteString)
                    } else {
                        self?.loadSharedRepresentations(from: provider, identifiers: self?.preferredTypeIdentifiers(from: provider) ?? [], index: 0)
                    }
                }
            }
            return
        }

        loadSharedRepresentations(from: provider, identifiers: preferredTypeIdentifiers(from: provider), index: 0)
    }

    private func loadSharedRepresentations(from provider: NSItemProvider, identifiers: [String], index: Int) {
        guard index < identifiers.count else {
            showError("Không đọc được link chia sẻ.")
            return
        }

        let typeIdentifier = identifiers[index]
        provider.loadDataRepresentation(forTypeIdentifier: typeIdentifier) { [weak self] data, _ in
            DispatchQueue.main.async {
                if let data,
                   let extractedURL = self?.extractURLString(from: data) {
                    self?.processURL(extractedURL)
                    return
                }

                self?.loadSharedFileRepresentation(from: provider, identifiers: identifiers, index: index)
            }
        }
    }

    private func loadSharedFileRepresentation(from provider: NSItemProvider, identifiers: [String], index: Int) {
        let typeIdentifier = identifiers[index]
        provider.loadFileRepresentation(forTypeIdentifier: typeIdentifier) { [weak self] url, _ in
            DispatchQueue.main.async {
                if let url,
                   let data = try? Data(contentsOf: url),
                   let extractedURL = self?.extractURLString(from: data) {
                    self?.processURL(extractedURL)
                    return
                }

                self?.loadSharedRepresentations(from: provider, identifiers: identifiers, index: index + 1)
            }
        }
    }

    private func preferredTypeIdentifiers(from provider: NSItemProvider) -> [String] {
        var ordered = [
            UTType.url.identifier,
            UTType.fileURL.identifier,
            UTType.plainText.identifier,
            "public.utf8-plain-text",
            UTType.text.identifier,
            UTType.html.identifier,
            UTType.data.identifier,
        ]

        for identifier in provider.registeredTypeIdentifiers where !ordered.contains(identifier) {
            ordered.append(identifier)
        }
        return ordered
    }

    private func extractURLString(from data: Data) -> String? {
        if let text = String(data: data, encoding: .utf8)
            ?? String(data: data, encoding: .unicode)
            ?? String(data: data, encoding: .ascii),
           let url = extractFirstURL(from: text) {
            return url
        }

        if let object = try? JSONSerialization.jsonObject(with: data),
           let url = extractURL(fromJSONObject: object) {
            return url
        }

        if let propertyList = try? PropertyListSerialization.propertyList(from: data, options: [], format: nil),
           let url = extractURL(fromJSONObject: propertyList) {
            return url
        }

        return nil
    }

    private func extractFirstURL(from text: String) -> String? {
        let normalized = text.replacingOccurrences(of: "\u{00A0}", with: " ")
        let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)
        let fullRange = NSRange(normalized.startIndex..., in: normalized)

        for match in detector?.matches(in: normalized, range: fullRange) ?? [] {
            guard let range = Range(match.range, in: normalized) else { continue }
            if let sanitized = sanitizeSharedURLCandidate(String(normalized[range])) {
                return sanitized
            }
        }

        let pattern = try? NSRegularExpression(pattern: "https?://[^\\s]+")
        if let match = pattern?.firstMatch(in: normalized, range: fullRange),
           let range = Range(match.range, in: normalized),
           let sanitized = sanitizeSharedURLCandidate(String(normalized[range])) {
            return sanitized
        }
        return nil
    }

    private func sanitizeSharedURLCandidate(_ rawValue: String) -> String? {
        if let shortShopeeURL = extractShopeeShortURL(from: rawValue) {
            return shortShopeeURL
        }

        let trailingJunk = CharacterSet.whitespacesAndNewlines
            .union(CharacterSet(charactersIn: ".,;:!?)>]}'\"\\"))
        let trimmed = rawValue.trimmingCharacters(in: trailingJunk)

        guard let components = URLComponents(string: trimmed),
              let scheme = components.scheme?.lowercased(),
              ["http", "https"].contains(scheme),
              components.host != nil else {
            return nil
        }

        return components.url?.absoluteString ?? trimmed
    }

    private func extractShopeeShortURL(from rawValue: String) -> String? {
        let pattern = #"https?://s\.shopee\.[A-Za-z.]+/[A-Za-z0-9]+"#
        guard let regex = try? NSRegularExpression(pattern: pattern),
              let match = regex.firstMatch(in: rawValue, range: NSRange(rawValue.startIndex..., in: rawValue)),
              let range = Range(match.range, in: rawValue) else {
            return nil
        }

        return String(rawValue[range])
    }

    private func extractURL(fromJSONObject object: Any) -> String? {
        if let string = object as? String, let url = extractFirstURL(from: string) {
            return url
        }

        if let url = object as? URL {
            return url.absoluteString
        }

        if let dictionary = object as? [String: Any] {
            for value in dictionary.values {
                if let url = extractURL(fromJSONObject: value) {
                    return url
                }
            }
        }

        if let array = object as? [Any] {
            for value in array {
                if let url = extractURL(fromJSONObject: value) {
                    return url
                }
            }
        }

        return nil
    }

    private func processURL(_ urlString: String) {
        originalURLString = sanitizeSharedURLCandidate(urlString)
            ?? urlString.trimmingCharacters(in: .whitespacesAndNewlines)
        originalLinkTitleLabel.text = "Link gốc"
        originalLinkLabel.textColor = .secondaryLabel
        originalLinkLabel.text = originalURLString
        cashbackLinkTitleLabel.text = "Link nhận hạt gạo"
        cashbackLinkLabel.text = "Sẵn sàng chuyển sang app \(ShareExtensionConfig.appName)"
        cashbackLinkLabel.textColor = UIColor(red: 234/255, green: 88/255, blue: 12/255, alpha: 1)
        cashbackLinkPillView.isUserInteractionEnabled = false
        spinner.startAnimating()
        spinnerWrap.isHidden = false
        titleLabel.text = "\(ShareExtensionConfig.appName) đã nhận link"
        countdownLabel.isHidden = true
        closeButton.isHidden = true
        chartStatusLabel.isHidden = false
        chartView.setState(.loading)
        chartStatusLabel.text = "Đang chuẩn bị thông báo để mở app \(ShareExtensionConfig.appName)."
        notificationGuideView.isHidden = true
        productRow.isHidden = true

        guard originalURLString.lowercased().contains("shopee") else {
            showError("\(ShareExtensionConfig.appName) Share hiện hỗ trợ link Shopee trước.")
            return
        }

        prepareHandoffConfirmation()
    }

    @MainActor
    private func prepareHandoffConfirmation() {
        ShareHandoffStore.savePendingShopeeShare(originalURL: originalURLString)
        spinner.stopAnimating()
        spinnerWrap.isHidden = true
        productRow.isHidden = true
        metricsStack.isHidden = true
        chartView.isHidden = true
        footerLabel.isHidden = true
        notificationGuideView.isHidden = false
        chartStatusLabel.text = "Đợi thông báo \(ShareExtensionConfig.appName) xuất hiện, sau đó nhấn vào thông báo để tiếp tục."
        closeButton.setTitle("Đóng", for: .normal)
        closeButton.setTitleColor(UIColor(red: 234/255, green: 88/255, blue: 12/255, alpha: 1), for: .normal)
        closeButton.isHidden = false
        scheduleOpenAppNotification()
    }

    @objc private func cashbackLinkTapped() {
        openGeneratedLink()
    }

    private func generateAffiliateLink(for originalURL: String) async -> String? {
        let accessToken = sharedAccessToken()

        if let accessToken, !accessToken.isEmpty {
            do {
                return try await requestShopeeLink(path: "/shopee/generate-link", body: ["originalLink": originalURL], accessToken: accessToken)
            } catch ShareExtensionError.unauthorized {
                if let refreshedToken = try? await refreshSharedAccessToken() {
                    return try? await requestShopeeLink(path: "/shopee/generate-link", body: ["originalLink": originalURL], accessToken: refreshedToken)
                }
            } catch {
                breakOnNoop(error)
            }
        }

        if let fallbackLink = try? await requestTrackingFallback(originalURL: originalURL) {
            return fallbackLink
        }

        return nil
    }

    private func fetchPriceHistory(for originalURL: String) async -> PriceHistoryResponse? {
        let accessToken = sharedAccessToken()
        do {
            return try await requestPriceHistory(url: originalURL, accessToken: accessToken)
        } catch ShareExtensionError.unauthorized {
            if let refreshedToken = try? await refreshSharedAccessToken() {
                return try? await requestPriceHistory(url: originalURL, accessToken: refreshedToken)
            }
            return nil
        } catch {
            return nil
        }
    }

    private func requestShopeeLink(path: String, body: [String: Any], accessToken: String) async throws -> String {
        let url = URL(string: "\(ShareExtensionConfig.apiBaseURL)\(path)")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(ShareExtensionConfig.platform, forHTTPHeaderField: "X-Platform")
        request.setValue(ShareExtensionConfig.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(ShareExtensionConfig.sourceApp, forHTTPHeaderField: "X-Source-App")
        request.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw ShareExtensionError.requestFailed
        }

        guard (200...299).contains(http.statusCode) else {
            if http.statusCode == 401 {
                throw ShareExtensionError.unauthorized
            }
            throw ShareExtensionError.requestFailed
        }

        let payload = try JSONDecoder().decode(ShareShopeeGenerateLinkResponse.self, from: data)
        return payload.shortLink ?? payload.originalUrl ?? ""
    }

    private func requestTrackingFallback(originalURL: String) async throws -> String {
        let url = URL(string: "\(ShareExtensionConfig.apiBaseURL)/tracking/generate")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(ShareExtensionConfig.platform, forHTTPHeaderField: "X-Platform")
        request.setValue(ShareExtensionConfig.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(ShareExtensionConfig.sourceApp, forHTTPHeaderField: "X-Source-App")
        request.httpBody = try JSONSerialization.data(withJSONObject: [
            "url": originalURL,
            "platform": "shopee",
        ])

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            throw ShareExtensionError.requestFailed
        }

        let payload = try JSONDecoder().decode(ShareTrackingGenerateResponse.self, from: data)
        return payload.data?.shortUrl
            ?? payload.data?.affiliateUrl
            ?? payload.data?.url
            ?? payload.data?.originalUrl
            ?? ""
    }

    private func requestPriceHistory(url originalURL: String, accessToken: String?) async throws -> PriceHistoryResponse {
        let url = URL(string: "\(ShareExtensionConfig.apiBaseURL)/shopee/price-history")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(ShareExtensionConfig.platform, forHTTPHeaderField: "X-Platform")
        request.setValue(ShareExtensionConfig.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(ShareExtensionConfig.sourceApp, forHTTPHeaderField: "X-Source-App")
        if let accessToken, !accessToken.isEmpty {
            request.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        }
        request.httpBody = try JSONSerialization.data(withJSONObject: ["url": originalURL])

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw ShareExtensionError.requestFailed
        }

        guard (200...299).contains(http.statusCode) else {
            if http.statusCode == 401 {
                throw ShareExtensionError.unauthorized
            }
            throw ShareExtensionError.requestFailed
        }

        return try JSONDecoder().decode(PriceHistoryResponse.self, from: data)
    }

    private func sharedAccessToken() -> String? {
        guard let defaults = UserDefaults(suiteName: ShareExtensionConfig.appGroupID) else {
            return nil
        }
        return defaults.string(forKey: ShareExtensionConfig.accessTokenKey)
    }

    private func sharedRefreshToken() -> String? {
        guard let defaults = UserDefaults(suiteName: ShareExtensionConfig.appGroupID) else {
            return nil
        }
        return defaults.string(forKey: ShareExtensionConfig.refreshTokenKey)
    }

    private func refreshSharedAccessToken() async throws -> String {
        guard let refreshToken = sharedRefreshToken(), !refreshToken.isEmpty else {
            throw ShareExtensionError.unauthorized
        }

        let url = URL(string: "\(ShareExtensionConfig.apiBaseURL)/auth/refresh")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(ShareExtensionConfig.platform, forHTTPHeaderField: "X-Platform")
        request.setValue(ShareExtensionConfig.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(ShareExtensionConfig.sourceApp, forHTTPHeaderField: "X-Source-App")
        request.httpBody = try JSONSerialization.data(withJSONObject: ["refreshToken": refreshToken])

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
            throw ShareExtensionError.unauthorized
        }

        let decoded = try JSONDecoder().decode(ShareRefreshTokenResponse.self, from: data)
        guard let auth = decoded.data else {
            throw ShareExtensionError.unauthorized
        }

        saveSharedTokens(accessToken: auth.accessToken, refreshToken: auth.refreshToken)
        return auth.accessToken
    }

    private func saveSharedTokens(accessToken: String, refreshToken: String) {
        guard let defaults = UserDefaults(suiteName: ShareExtensionConfig.appGroupID) else {
            return
        }
        defaults.set(accessToken, forKey: ShareExtensionConfig.accessTokenKey)
        defaults.set(refreshToken, forKey: ShareExtensionConfig.refreshTokenKey)
        defaults.synchronize()
    }

    @MainActor
    private func openGeneratedLink() {
        let destinationString = generatedLinkString.isEmpty ? originalURLString : generatedLinkString
        guard !destinationString.isEmpty else {
            showError("Không thể mở app \(ShareExtensionConfig.appName).")
            return
        }

        countdownLabel.isHidden = true
        ShareHandoffStore.savePendingShopeeShare(originalURL: originalURLString.isEmpty ? destinationString : originalURLString)
        prepareHandoffConfirmation()
    }

    private func scheduleOpenAppNotification() {
        let center = UNUserNotificationCenter.current()
        center.getNotificationSettings { [weak self] settings in
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral:
                self?.addOpenAppNotification(using: center)
            case .notDetermined:
                center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
                    if granted {
                        self?.addOpenAppNotification(using: center)
                    } else {
                        self?.showNotificationFallback()
                    }
                }
            case .denied:
                self?.showNotificationFallback()
            @unknown default:
                self?.showNotificationFallback()
            }
        }
    }

    private func addOpenAppNotification(using center: UNUserNotificationCenter) {
        let content = UNMutableNotificationContent()
        content.title = "\(ShareExtensionConfig.appName) đang xử lý link"
        content.body = "Nhấn vào đây để mở app \(ShareExtensionConfig.appName). Chúng tôi sẽ tự chuyển hướng bạn đến Shopee."
        content.sound = .default
        content.userInfo = [
            "deepLink": ShareExtensionConfig.handoffURLString,
            "source": "share_extension",
            ShareExtensionConfig.notificationPendingURLKey: originalURLString,
        ]

        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 0.7, repeats: false)
        let request = UNNotificationRequest(
            identifier: ShareExtensionConfig.notificationIdentifier,
            content: content,
            trigger: trigger
        )

        center.removePendingNotificationRequests(withIdentifiers: [ShareExtensionConfig.notificationIdentifier])
        center.add(request) { [weak self] error in
            DispatchQueue.main.async {
                if let error {
                    #if DEBUG
                    print("[VunVenShare] Failed to schedule notification: \(error)")
                    #endif
                    self?.showNotificationFallback()
                } else {
                    self?.titleLabel.text = "\(ShareExtensionConfig.appName) đã nhận link"
                    self?.cashbackLinkLabel.text = "Đã gửi thông báo mở \(ShareExtensionConfig.appName)"
                    self?.chartStatusLabel.text = "Nhấn vào thông báo \(ShareExtensionConfig.appName) để app tự tạo link nhận hạt gạo và chuyển sang Shopee."
                }
            }
        }
    }

    private func showNotificationFallback() {
        DispatchQueue.main.async { [weak self] in
            self?.titleLabel.text = "\(ShareExtensionConfig.appName) đã nhận link"
            self?.cashbackLinkLabel.text = "Mở app \(ShareExtensionConfig.appName) để tiếp tục"
            self?.notificationGuideView.isHidden = false
            self?.chartStatusLabel.text = "Thiết bị chưa cho phép thông báo. Hãy mở app \(ShareExtensionConfig.appName) để app tự xử lý link và chuyển sang Shopee."
        }
    }

    @MainActor
    private func showError(_ message: String) {
        countdownTimer?.invalidate()
        spinner.stopAnimating()
        spinnerWrap.isHidden = true
        closeButton.setTitle("Đóng", for: .normal)
        closeButton.setTitleColor(.secondaryLabel, for: .normal)
        closeButton.isHidden = false
        chartStatusLabel.isHidden = false
        chartStatusLabel.text = message
    }

    @MainActor
    private func applyProductInfo(from response: PriceHistoryResponse?) {
        guard let product = response?.product else {
            productRow.isHidden = true
            currentPriceLabel.text = "--"
            originalPriceLabel.attributedText = nil
            soldLabel.text = nil
            return
        }

        productRow.isHidden = false
        productLabel.text = product.name?.isEmpty == false ? product.name : "Sản phẩm Shopee"
        currentPriceLabel.text = formatCurrency(product.price)
        soldLabel.text = product.historical_sold > 0 ? "Đã bán \(formatSold(product.historical_sold))" : nil

        if product.price_before_discount > product.price {
            let discount = Int(round((1 - (Double(product.price) / Double(max(product.price_before_discount, 1)))) * 100))
            originalPriceLabel.attributedText = strikethroughText(formatCurrency(product.price_before_discount))
            discountBadgeLabel.text = " -\(discount)% "
            discountBadgeLabel.isHidden = false
        } else {
            originalPriceLabel.attributedText = nil
            discountBadgeLabel.isHidden = true
        }

        loadProductImage(from: product.image)
    }

    @MainActor
    private func applyPriceMetrics(from prices: [Int]) {
        guard let current = prices.last, let low = prices.min(), let high = prices.max() else { return }
        let baseline = max(prices.first ?? current, 1)
        let changePercent = Int(round((Double(current - baseline) / Double(baseline)) * 100))

        currentMetricView.configure(title: "HIỆN TẠI", value: formatCurrency(current), subtitle: "Ổn định", accent: UIColor.systemGray, background: UIColor.secondarySystemBackground)
        lowMetricView.configure(title: "THẤP", value: formatCurrency(low), subtitle: nil, accent: UIColor.systemGreen, background: UIColor.systemGreen.withAlphaComponent(0.08))
        highMetricView.configure(title: "CAO", value: formatCurrency(high), subtitle: nil, accent: UIColor.systemOrange, background: UIColor.systemOrange.withAlphaComponent(0.08))
        changeMetricView.configure(title: "BIẾN", value: "\(changePercent > 0 ? "+" : "")\(changePercent)%", subtitle: nil, accent: UIColor.systemYellow, background: UIColor.systemYellow.withAlphaComponent(0.12))
    }

    @MainActor
    private func loadProductImage(from urlString: String?) {
        productImageTask?.cancel()
        guard let urlString, let url = URL(string: urlString) else {
            productImageView.image = nil
            return
        }

        productImageTask = URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
            guard let self, let data, let image = UIImage(data: data) else { return }
            DispatchQueue.main.async {
                self.productImageView.image = image
            }
        }
        productImageTask?.resume()
    }

    private func formatCurrency(_ value: Int) -> String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        formatter.decimalSeparator = ","
        let amount = formatter.string(from: NSNumber(value: value)) ?? "\(value)"
        return "\(amount)đ"
    }

    private func formatSold(_ value: Int) -> String {
        if value >= 1_000_000 {
            return String(format: "%.1fM", Double(value) / 1_000_000).replacingOccurrences(of: ".0", with: "")
        }
        if value >= 1_000 {
            return String(format: "%.0fk", Double(value) / 1_000)
        }
        return "\(value)"
    }

    private func strikethroughText(_ text: String) -> NSAttributedString {
        NSAttributedString(
            string: text,
            attributes: [
                .strikethroughStyle: NSUnderlineStyle.single.rawValue,
                .foregroundColor: UIColor.secondaryLabel,
            ]
        )
    }

    private func breakOnNoop(_ error: Error) {
        _ = error
    }

    @objc private func closeTapped() {
        extensionContext?.completeRequest(returningItems: nil)
    }
}

private enum ShareExtensionError: Error {
    case requestFailed
    case unauthorized
}

private struct ShareShopeeGenerateLinkResponse: Codable {
    let success: Bool?
    let shortLink: String?
    let originalUrl: String?
}

private struct ShareTrackingGenerateResponse: Codable {
    let success: Bool?
    let data: ShareTrackingGenerateData?
}

private struct ShareTrackingGenerateData: Codable {
    let affiliateUrl: String?
    let shortUrl: String?
    let originalUrl: String?
    let url: String?
}

private struct ShareRefreshTokenResponse: Codable {
    let success: Bool?
    let data: ShareRefreshAuthData?
}

private struct ShareRefreshAuthData: Codable {
    let accessToken: String
    let refreshToken: String
}

private final class PriceMetricView: UIView {
    private let titleLabel = UILabel()
    private let valueLabel = UILabel()
    private let subtitleLabel = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        layer.cornerRadius = 8

        titleLabel.font = .systemFont(ofSize: 8, weight: .semibold)
        titleLabel.textAlignment = .center
        titleLabel.textColor = .secondaryLabel
        titleLabel.translatesAutoresizingMaskIntoConstraints = false
        addSubview(titleLabel)

        valueLabel.font = .systemFont(ofSize: 11, weight: .bold)
        valueLabel.textAlignment = .center
        valueLabel.translatesAutoresizingMaskIntoConstraints = false
        addSubview(valueLabel)

        subtitleLabel.font = .systemFont(ofSize: 8, weight: .regular)
        subtitleLabel.textAlignment = .center
        subtitleLabel.textColor = .secondaryLabel
        subtitleLabel.translatesAutoresizingMaskIntoConstraints = false
        addSubview(subtitleLabel)

        NSLayoutConstraint.activate([
            heightAnchor.constraint(equalToConstant: 56),
            titleLabel.topAnchor.constraint(equalTo: topAnchor, constant: 8),
            titleLabel.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 4),
            titleLabel.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -4),
            valueLabel.topAnchor.constraint(equalTo: titleLabel.bottomAnchor, constant: 4),
            valueLabel.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 4),
            valueLabel.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -4),
            subtitleLabel.topAnchor.constraint(equalTo: valueLabel.bottomAnchor, constant: 1),
            subtitleLabel.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 4),
            subtitleLabel.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -4),
            subtitleLabel.bottomAnchor.constraint(lessThanOrEqualTo: bottomAnchor, constant: -6),
        ])
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    func configure(title: String, value: String, subtitle: String?, accent: UIColor, background: UIColor) {
        titleLabel.text = title
        valueLabel.text = value
        valueLabel.textColor = accent
        subtitleLabel.text = subtitle
        subtitleLabel.isHidden = subtitle == nil
        self.backgroundColor = background
    }
}

private final class PriceSparklineView: UIView {
    enum State {
        case loading
        case unavailable
        case insufficientData
        case chart([Int], [Int])
    }

    private var state: State = .loading {
        didSet { setNeedsLayout() }
    }

    private let lineLayer = CAShapeLayer()
    private let fillLayer = CAShapeLayer()
    private let gridLayer = CAShapeLayer()
    private let placeholderLabel = UILabel()
    private let currentDotOuterLayer = CAShapeLayer()
    private let currentDotInnerLayer = CAShapeLayer()
    private var yAxisLabels: [UILabel] = []
    private var xAxisLabels: [UILabel] = []

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .systemBackground
        layer.cornerRadius = 14

        gridLayer.strokeColor = UIColor.separator.withAlphaComponent(0.16).cgColor
        gridLayer.lineWidth = 0.75
        gridLayer.fillColor = UIColor.clear.cgColor

        fillLayer.fillColor = UIColor.systemOrange.withAlphaComponent(0.10).cgColor
        lineLayer.strokeColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 1).cgColor
        lineLayer.lineWidth = 2
        lineLayer.fillColor = UIColor.clear.cgColor
        lineLayer.lineJoin = .round
        lineLayer.lineCap = .round

        currentDotOuterLayer.fillColor = UIColor.systemOrange.withAlphaComponent(0.2).cgColor
        currentDotInnerLayer.fillColor = UIColor(red: 1.0, green: 0.45, blue: 0.15, alpha: 1).cgColor

        placeholderLabel.text = "Đang lấy lịch sử giá..."
        placeholderLabel.font = .systemFont(ofSize: 12, weight: .medium)
        placeholderLabel.textColor = .secondaryLabel
        placeholderLabel.textAlignment = .center
        placeholderLabel.translatesAutoresizingMaskIntoConstraints = false
        addSubview(placeholderLabel)

        NSLayoutConstraint.activate([
            placeholderLabel.centerXAnchor.constraint(equalTo: centerXAnchor),
            placeholderLabel.centerYAnchor.constraint(equalTo: centerYAnchor),
        ])

        layer.addSublayer(gridLayer)
        layer.addSublayer(fillLayer)
        layer.addSublayer(lineLayer)
        layer.addSublayer(currentDotOuterLayer)
        layer.addSublayer(currentDotInnerLayer)

        for _ in 0..<4 {
            let label = UILabel()
            label.font = .systemFont(ofSize: 8)
            label.textColor = UIColor.secondaryLabel.withAlphaComponent(0.7)
            label.textAlignment = .left
            addSubview(label)
            yAxisLabels.append(label)
        }

        for _ in 0..<4 {
            let label = UILabel()
            label.font = .systemFont(ofSize: 7)
            label.textColor = UIColor.secondaryLabel.withAlphaComponent(0.7)
            label.textAlignment = .center
            addSubview(label)
            xAxisLabels.append(label)
        }
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        drawGrid()

        guard case .chart(let prices, let timestamps) = state, prices.count > 1 else {
            lineLayer.path = nil
            fillLayer.path = nil
            currentDotOuterLayer.path = nil
            currentDotInnerLayer.path = nil
            yAxisLabels.forEach { $0.isHidden = true }
            xAxisLabels.forEach { $0.isHidden = true }
            placeholderLabel.isHidden = false
            switch state {
            case .loading:
                placeholderLabel.text = "Đang lấy lịch sử giá..."
            case .unavailable:
                placeholderLabel.text = "Chưa lấy được lịch sử giá"
            case .insufficientData:
                placeholderLabel.text = "Chưa đủ dữ liệu để vẽ biểu đồ"
            case .chart:
                placeholderLabel.text = "Chưa đủ dữ liệu để vẽ biểu đồ"
            }
            return
        }

        placeholderLabel.isHidden = true

        let currentPrice = prices.last ?? 0
        let minPrice = prices.min() ?? 0
        let maxPrice = prices.max() ?? 0
        let chartMin = Double(minPrice) * 0.95
        let chartMax = Double(maxPrice) * 1.05
        let range = max(chartMax - chartMin, 1)
        let leftMargin: CGFloat = 34
        let bottomMargin: CGFloat = 20
        let topMargin: CGFloat = 8
        let rightMargin: CGFloat = 8
        let plotWidth = bounds.width - leftMargin - rightMargin
        let plotHeight = bounds.height - topMargin - bottomMargin
        let points = prices.enumerated().map { index, price in
            CGPoint(
                x: leftMargin + plotWidth * CGFloat(index) / CGFloat(max(prices.count - 1, 1)),
                y: topMargin + plotHeight * (1 - CGFloat((Double(price) - chartMin) / range))
            )
        }

        updateYAxisLabels(chartMin: chartMin, range: range, topMargin: topMargin, plotHeight: plotHeight)
        updateXAxisLabels(timestamps: timestamps, leftMargin: leftMargin, plotWidth: plotWidth, baselineY: topMargin + plotHeight + 6)

        let linePath = catmullRomBezierPath(points: points)
        let fillPath = UIBezierPath(cgPath: linePath.cgPath)
        if let last = points.last, let first = points.first {
            fillPath.addLine(to: CGPoint(x: last.x, y: topMargin + plotHeight))
            fillPath.addLine(to: CGPoint(x: first.x, y: topMargin + plotHeight))
            fillPath.close()
        }

        lineLayer.path = linePath.cgPath
        fillLayer.path = fillPath.cgPath

        let currentY = topMargin + plotHeight * (1 - CGFloat((Double(currentPrice) - chartMin) / range))
        let currentX = leftMargin + plotWidth
        currentDotOuterLayer.path = UIBezierPath(ovalIn: CGRect(x: currentX - 7, y: currentY - 7, width: 14, height: 14)).cgPath
        currentDotInnerLayer.path = UIBezierPath(ovalIn: CGRect(x: currentX - 3, y: currentY - 3, width: 6, height: 6)).cgPath
    }

    private func drawGrid() {
        let path = UIBezierPath()
        let leftMargin: CGFloat = 34
        let bottomMargin: CGFloat = 20
        let topMargin: CGFloat = 8
        let rightMargin: CGFloat = 8
        let plotWidth = bounds.width - leftMargin - rightMargin
        let plotHeight = bounds.height - topMargin - bottomMargin
        let steps = 3
        for index in 0...steps {
            let y = topMargin + (CGFloat(index) / CGFloat(steps)) * plotHeight
            path.move(to: CGPoint(x: leftMargin, y: y))
            path.addLine(to: CGPoint(x: leftMargin + plotWidth, y: y))
        }
        gridLayer.path = path.cgPath
    }

    private func updateYAxisLabels(chartMin: Double, range: Double, topMargin: CGFloat, plotHeight: CGFloat) {
        for (index, label) in yAxisLabels.enumerated() {
            let fraction = Double(index) / Double(max(yAxisLabels.count - 1, 1))
            let value = chartMin + range * (1 - fraction)
            let y = topMargin + plotHeight * CGFloat(fraction) - 7
            label.text = compactPrice(value)
            label.frame = CGRect(x: 2, y: y, width: 28, height: 14)
            label.isHidden = false
        }
    }

    private func updateXAxisLabels(timestamps: [Int], leftMargin: CGFloat, plotWidth: CGFloat, baselineY: CGFloat) {
        guard !timestamps.isEmpty else {
            xAxisLabels.forEach { $0.isHidden = true }
            return
        }
        let labelIndices = xAxisLabelIndices(count: timestamps.count, maxLabels: xAxisLabels.count)
        for (displayIndex, label) in xAxisLabels.enumerated() {
            guard displayIndex < labelIndices.count else {
                label.isHidden = true
                continue
            }
            let sourceIndex = labelIndices[displayIndex]
            let x = leftMargin + plotWidth * CGFloat(sourceIndex) / CGFloat(max(timestamps.count - 1, 1))
            label.text = formatTimestamp(timestamps[sourceIndex])
            label.frame = CGRect(x: x - 26, y: baselineY, width: 52, height: 12)
            label.isHidden = false
        }
    }

    private func compactPrice(_ value: Double) -> String {
        if value >= 1_000_000 { return String(format: "%.1fM", value / 1_000_000) }
        if value >= 1_000 { return String(format: "%.0fk", value / 1_000) }
        return "\(Int(value))"
    }

    private func xAxisLabelIndices(count: Int, maxLabels: Int) -> [Int] {
        guard count > 1 else { return [0] }
        if count <= maxLabels { return Array(0..<count) }
        var indices: [Int] = [0]
        let step = Double(count - 1) / Double(maxLabels - 1)
        for i in 1..<maxLabels - 1 {
            indices.append(Int(Double(i) * step))
        }
        indices.append(count - 1)
        return indices
    }

    private func formatTimestamp(_ ts: Int) -> String {
        let interval = ts > 1_000_000_000_000 ? Double(ts) / 1000.0 : Double(ts)
        let date = Date(timeIntervalSince1970: interval)
        let formatter = DateFormatter()
        formatter.dateFormat = "dd/MM/yyyy"
        return formatter.string(from: date)
    }

    private func catmullRomBezierPath(points: [CGPoint]) -> UIBezierPath {
        let path = UIBezierPath()
        guard points.count > 1 else { return path }

        path.move(to: points[0])

        if points.count == 2 {
            path.addLine(to: points[1])
            return path
        }

        for index in 0..<(points.count - 1) {
            let p0 = index > 0 ? points[index - 1] : points[index]
            let p1 = points[index]
            let p2 = points[index + 1]
            let p3 = index + 2 < points.count ? points[index + 2] : points[index + 1]

            let cp1 = CGPoint(
                x: p1.x + (p2.x - p0.x) / 6,
                y: p1.y + (p2.y - p0.y) / 6
            )
            let cp2 = CGPoint(
                x: p2.x - (p3.x - p1.x) / 6,
                y: p2.y - (p3.y - p1.y) / 6
            )

            path.addCurve(to: p2, controlPoint1: cp1, controlPoint2: cp2)
        }

        return path
    }

    func setState(_ state: State) {
        self.state = state
    }
}

import SwiftUI
import UIKit

@Observable
@MainActor
final class FacebookOfferViewModel {
    var config: FacebookOfferModuleConfig?
    var linkInput = ""
    var generatedAffiliateLink = ""
    var generatedShortLink = ""
    var isLoading = false
    var isGenerating = false
    var errorMessage: String?
    var copied = false

    func load() async {
        isLoading = true
        errorMessage = nil
        do {
            let config: FacebookOfferModuleConfig = try await APIClient.shared.request(.facebookOfferConfig())
            self.config = config
            if !config.isEnabled {
                errorMessage = "Tính năng này hiện đang tắt."
            }
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }

    func generateLink() async {
        guard let config, config.isEnabled else { return }
        let originalLink = linkInput.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !originalLink.isEmpty else { return }

        isGenerating = true
        errorMessage = nil
        copied = false
        generatedAffiliateLink = ""
        generatedShortLink = ""

        do {
            let result: FacebookOfferGenerateLinkResult = try await APIClient.shared.request(
                .facebookOfferGenerateLink(
                    originalLink: originalLink,
                    subId1: config.trackingSource ?? Config.trackingSource
                )
            )
            generatedAffiliateLink = result.affiliateLink ?? ""
            generatedShortLink = result.shortLink ?? ""
            if generatedAffiliateLink.isEmpty {
                errorMessage = "Không tạo được link."
            } else {
                HapticManager.notification(.success)
            }
        } catch {
            errorMessage = error.localizedDescription
        }

        isGenerating = false
    }

    func copyGeneratedLink() {
        guard !generatedAffiliateLink.isEmpty else { return }
        UIPasteboard.general.string = generatedAffiliateLink
        copied = true
        HapticManager.notification(.success)
        Task { @MainActor in
            try? await Task.sleep(for: .seconds(2))
            copied = false
        }
    }

    func openFacebookPost() {
        guard let urlString = config?.facebookPostUrl,
              let url = URL(string: urlString) else { return }
        UIApplication.shared.open(url)
    }
}

struct FacebookOfferView: View {
    @State private var vm = FacebookOfferViewModel()

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 16) {
                headerCard
                inputCard
                stepsCard
                resultCard
            }
            .padding(16)
            .padding(.bottom, 120)
        }
        .background(Color.tvBackground)
        .navigationTitle(vm.config?.title ?? "Facebook Offer")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            await vm.load()
        }
        .overlay {
            if vm.isLoading && vm.config == nil {
                ProgressView()
            }
        }
    }

    private var headerCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                ZStack {
                    Circle()
                        .fill(Color.tvInfo.opacity(0.12))
                        .frame(width: 44, height: 44)
                    Image(systemName: "bubble.left.and.bubble.right.fill")
                        .font(.system(size: 18))
                        .foregroundStyle(Color.tvInfo)
                }

                VStack(alignment: .leading, spacing: 4) {
                    Text("Facebook Offer")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(Color.tvInfo)

                    if let subtitle = vm.config?.subtitle, !subtitle.isEmpty {
                        Text(subtitle)
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundStyle(Color.tvGray900)
                            .fixedSize(horizontal: false, vertical: true)
                    }

                    if let supportText = vm.config?.supportText, !supportText.isEmpty {
                        Text(supportText)
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray500)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
            }

            if let trackingNote = vm.config?.trackingNote, !trackingNote.isEmpty {
                Text(trackingNote)
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(Color.tvWarning)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 10)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.tvWarning.opacity(0.08))
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            if let errorMessage = vm.errorMessage, vm.generatedAffiliateLink.isEmpty {
                Text(errorMessage)
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(Color.tvDanger)
            }
        }
        .padding(16)
        .tvCard()
    }

    private var inputCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(vm.config?.inputLabel ?? "Link Shopee gốc")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Color.tvGray900)

            TextField(
                vm.config?.inputPlaceholder ?? "https://shopee.vn/product/...",
                text: $vm.linkInput
            )
            .font(.system(size: 14))
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
            .padding(12)
            .background(Color.tvGray50)
            .clipShape(RoundedRectangle(cornerRadius: 12))

            PrimaryButton(
                vm.isGenerating
                    ? (vm.config?.loadingLabel ?? "Đang tạo...")
                    : (vm.config?.submitLabel ?? "Tạo Link"),
                isLoading: vm.isGenerating
            ) {
                Task { await vm.generateLink() }
            }
            .disabled(vm.linkInput.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || vm.isGenerating || vm.config?.isEnabled == false)
        }
        .padding(16)
        .tvCard()
    }

    private var stepsCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            if let steps = vm.config?.steps, !steps.isEmpty {
                ForEach(Array(steps.enumerated()), id: \.offset) { index, step in
                    HStack(alignment: .top, spacing: 10) {
                        ZStack {
                            Circle()
                                .fill(Color.tvPrimary.opacity(0.12))
                                .frame(width: 24, height: 24)
                            Text("\(index + 1)")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(Color.tvPrimary)
                        }

                        Text(step)
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray700)
                            .fixedSize(horizontal: false, vertical: true)

                        Spacer(minLength: 0)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.vertical, 2)
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    private var resultCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            if !vm.generatedAffiliateLink.isEmpty {
                Text(vm.config?.successTitle ?? "Link đã tạo thành công")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)

                Text(vm.generatedAffiliateLink)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(Color.tvPrimary)
                    .textSelection(.enabled)
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.tvPrimaryLight)
                    .clipShape(RoundedRectangle(cornerRadius: 12))

                HStack(spacing: 10) {
                    Button {
                        vm.copyGeneratedLink()
                    } label: {
                        Text(vm.copied ? (vm.config?.copiedLabel ?? "Đã copy!") : (vm.config?.copyLabel ?? "Copy"))
                            .font(.system(size: 14, weight: .semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.tvPrimary)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    Button {
                        vm.openFacebookPost()
                    } label: {
                        VStack(spacing: 2) {
                            Text(vm.config?.articleCtaTitle ?? "Bấm vào đây để mở bài viết")
                                .font(.system(size: 13, weight: .semibold))
                            if let subtitle = vm.config?.articleCtaSubtitle, !subtitle.isEmpty {
                                Text(subtitle)
                                    .font(.system(size: 10))
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .foregroundStyle(Color.tvGray700)
                        .background(Color.tvGray100)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }
            } else if let openFacebookTitle = vm.config?.openFacebookCtaTitle,
                      let openFacebookSubtitle = vm.config?.openFacebookCtaSubtitle,
                      !openFacebookTitle.isEmpty {
                Button {
                    vm.openFacebookPost()
                } label: {
                    HStack(spacing: 12) {
                        ZStack {
                            Circle()
                                .fill(Color.tvInfo.opacity(0.12))
                                .frame(width: 42, height: 42)
                            Image(systemName: "arrow.up.right.square.fill")
                                .font(.system(size: 16))
                                .foregroundStyle(Color.tvInfo)
                        }

                        VStack(alignment: .leading, spacing: 4) {
                            Text(openFacebookTitle)
                                .font(.system(size: 14, weight: .semibold))
                                .foregroundStyle(Color.tvGray900)
                            Text(openFacebookSubtitle)
                                .font(.system(size: 12))
                                .foregroundStyle(Color.tvGray500)
                                .multilineTextAlignment(.leading)
                        }

                        Spacer(minLength: 0)

                        Image(systemName: "chevron.right")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(Color.tvGray400)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(14)
                    .background(Color.tvGray50)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }
            }

            if let errorMessage = vm.errorMessage, !vm.generatedAffiliateLink.isEmpty {
                Text(errorMessage)
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(Color.tvDanger)
            }
        }
        .padding(16)
        .tvCard()
    }
}

#Preview {
    NavigationStack {
        FacebookOfferView()
    }
}

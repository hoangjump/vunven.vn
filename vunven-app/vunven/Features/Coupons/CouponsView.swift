import SwiftUI

@Observable
final class CouponsViewModel {
    var coupons: [Coupon] = []
    var myCoupons: [CouponClaim] = []
    var isLoading = false
    var error: String?
    var claimingCode: String?
    var claimSuccess = false

    func load() async {
        isLoading = true
        async let couponsReq = try? APIClient.shared.request(.featuredCoupons) as [Coupon]
        async let myReq = try? APIClient.shared.request(.myCoupons) as [CouponClaim]

        coupons = (await couponsReq) ?? []
        myCoupons = (await myReq) ?? []
        isLoading = false
    }

    func claim(code: String) async {
        claimingCode = code
        do {
            let _: CouponClaim = try await APIClient.shared.request(.claimCoupon(code: code))
            claimSuccess = true
            HapticManager.notification(.success)
            await load()
        } catch {
            self.error = error.localizedDescription
        }
        claimingCode = nil

        if claimSuccess {
            Task { @MainActor in
                try? await Task.sleep(for: .seconds(2))
                claimSuccess = false
            }
        }
    }

    func copyCode(_ code: String) {
        UIPasteboard.general.string = code
        HapticManager.notification(.success)
    }
}

struct CouponsView: View {
    @State private var vm = CouponsViewModel()
    @State private var selectedPlatform: String? = nil

    private let platforms = [nil, "shopee", "lazada", "tiktok"]

    var filteredCoupons: [Coupon] {
        guard let platform = selectedPlatform else { return vm.coupons }
        return vm.coupons.filter { $0.platform == platform }
    }

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 16) {
                // Platform filter
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        platformChip(name: "Tất cả", platform: nil)
                        platformChip(name: "Shopee", platform: "shopee")
                        platformChip(name: "Lazada", platform: "lazada")
                        platformChip(name: "TikTok Shop", platform: "tiktok")
                    }
                    .padding(.horizontal, 16)
                }

                // My saved coupons
                if !vm.myCoupons.isEmpty {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Mã đã lưu (\(vm.myCoupons.count))")
                            .font(.system(size: 15, weight: .bold))
                            .padding(.horizontal, 16)

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 12) {
                                ForEach(vm.myCoupons) { claim in
                                    if let coupon = claim.coupon {
                                        savedCouponCard(coupon: coupon, status: claim.status)
                                    }
                                }
                            }
                            .padding(.horizontal, 16)
                        }
                    }
                }

                // All coupons
                VStack(alignment: .leading, spacing: 12) {
                    Text("Mã giảm giá hot")
                        .font(.system(size: 15, weight: .bold))
                        .padding(.horizontal, 16)

                    if filteredCoupons.isEmpty && !vm.isLoading {
                        Text("Chưa có mã giảm giá")
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvGray400)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 40)
                    }

                    ForEach(filteredCoupons) { coupon in
                        couponCard(coupon: coupon)
                            .padding(.horizontal, 16)
                    }
                }

                Spacer().frame(height: 100)
            }
            .padding(.top, 12)
        }
        .background(Color.tvBackground)
        .navigationTitle("Mã giảm giá")
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .overlay {
            if vm.isLoading { ProgressView() }
        }
    }

    // MARK: - Platform Chip

    private func platformChip(name: String, platform: String?) -> some View {
        Button {
            selectedPlatform = platform
        } label: {
            Text(name)
                .font(.system(size: 13, weight: selectedPlatform == platform ? .semibold : .regular))
                .foregroundStyle(selectedPlatform == platform ? .white : Color.tvGray700)
                .padding(.horizontal, 14)
                .padding(.vertical, 8)
                .background(selectedPlatform == platform ? Color.tvPrimary : Color.tvGray100)
                .clipShape(Capsule())
        }
    }

    // MARK: - Coupon Card

    private func couponCard(coupon: Coupon) -> some View {
        HStack(spacing: 0) {
            // Left: Discount
            VStack(spacing: 4) {
                Text(coupon.discountText)
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(Color.tvPrimary)
                    .multilineTextAlignment(.center)

                if !coupon.platformName.isEmpty {
                    Text(coupon.platformName)
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvPrimary.opacity(0.7))
                }
            }
            .frame(width: 90)
            .padding(.vertical, 16)
            .background(Color.tvPrimaryLight)

            // Dashed divider
            Rectangle()
                .fill(Color.tvGray200)
                .frame(width: 1)
                .padding(.vertical, 8)

            // Right: Info
            VStack(alignment: .leading, spacing: 4) {
                Text(coupon.title)
                    .font(.system(size: 14, weight: .semibold))
                    .lineLimit(1)

                if let desc = coupon.description {
                    Text(desc)
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                        .lineLimit(1)
                }

                if let minSpend = coupon.minSpend, minSpend > 0 {
                    Text("Đơn tối thiểu \(minSpend.vnd)")
                        .font(.system(size: 11))
                        .foregroundStyle(Color.tvGray400)
                }
            }
            .padding(.horizontal, 12)
            .frame(maxWidth: .infinity, alignment: .leading)

            // Action
            Button {
                Task { await vm.claim(code: coupon.code) }
            } label: {
                Text(vm.claimingCode == coupon.code ? "..." : "Lưu")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(Color.tvPrimary)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 6)
                    .background(Color.tvPrimaryLight)
                    .clipShape(Capsule())
            }
            .padding(.trailing, 12)
        }
        .background(Color.tvCard)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: .black.opacity(0.04), radius: 6, x: 0, y: 2)
    }

    // MARK: - Saved Coupon Card

    private func savedCouponCard(coupon: Coupon, status: String) -> some View {
        VStack(spacing: 8) {
            Text(coupon.discountText)
                .font(.system(size: 13, weight: .bold))
                .foregroundStyle(status == "used" ? Color.tvGray400 : Color.tvPrimary)

            Text(coupon.code)
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(Color.tvGray700)

            Button {
                vm.copyCode(coupon.code)
            } label: {
                Text(status == "used" ? "Đã dùng" : "Sao chép")
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(status == "used" ? Color.tvGray400 : .white)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 4)
                    .background(status == "used" ? Color.tvGray200 : Color.tvPrimary)
                    .clipShape(Capsule())
            }
            .disabled(status == "used")
        }
        .frame(width: 100)
        .padding(.vertical, 12)
        .background(Color.tvCard)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: .black.opacity(0.04), radius: 4, x: 0, y: 2)
    }
}

#Preview {
    NavigationStack {
        CouponsView()
    }
}

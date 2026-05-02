import SwiftUI

struct MainTabView: View {
    @Environment(DeepLinkRouter.self) private var deepLinkRouter
    @Environment(AppLanguageManager.self) private var languageManager
    @State private var selectedTab = 0
    @State private var symbolAnimationToken = 0

    var body: some View {
        ZStack(alignment: .bottom) {
            // Tab content
            Group {
                switch selectedTab {
                case 0: DashboardView()
                case 1: EarnPointsView()
                case 2: LinkGeneratorView()
                case 3: RewardsView()
                case 4: ProfileView()
                default: DashboardView()
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            VStack(spacing: 0) {
                Rectangle()
                    .fill(Color.tvGray200.opacity(0.75))
                    .frame(height: 0.5)

                HStack(spacing: 0) {
                    TabBarButton(iconDefault: "house", iconSelected: "house.fill", label: languageManager.text(.tabHome), tag: 0, selectedTab: $selectedTab, animationToken: symbolAnimationToken)

                    TabBarButton(iconDefault: "ticket", iconSelected: "ticket.fill", label: languageManager.text(.tabVoucher), tag: 1, selectedTab: $selectedTab, animationToken: symbolAnimationToken)

                    // Center Deal button
                    Button {
                        withAnimation(.easeInOut(duration: 0.15)) {
                            selectedTab = 2
                        }
                        symbolAnimationToken += 1
                        HapticManager.impact(.medium)
                    } label: {
                        VStack(spacing: 3) {
                            ZStack {
                                Circle()
                                    .fill(
                                        LinearGradient(
                                            colors: [
                                                Color(red: 1, green: 0.55, blue: 0.22),
                                                Color(red: 1, green: 0.40, blue: 0.08)
                                            ],
                                            startPoint: .topLeading,
                                            endPoint: .bottomTrailing
                                        )
                                    )
                                    .frame(width: 48, height: 48)
                                    .shadow(color: Color.tvPrimary.opacity(0.22), radius: 10, x: 0, y: 6)

                                AnimatedSFSymbol("tag.fill", color: .white, size: 18, weight: .semibold, trigger: symbolAnimationToken)
                            }
                            .offset(y: -16)

                            Text(languageManager.text(.tabDeal))
                                .font(.system(size: 10, weight: selectedTab == 2 ? .semibold : .regular))
                                .foregroundStyle(selectedTab == 2 ? Color.tvPrimary : Color.tvGray400)
                                .offset(y: -14)
                        }
                        .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.plain)

                    TabBarButton(iconDefault: "gift", iconSelected: "gift.fill", label: languageManager.text(.tabRewards), tag: 3, selectedTab: $selectedTab, animationToken: symbolAnimationToken)

                    TabBarButton(iconDefault: "person", iconSelected: "person.fill", label: languageManager.text(.tabProfile), tag: 4, selectedTab: $selectedTab, animationToken: symbolAnimationToken)
                }
                .padding(.top, 8)
                .padding(.bottom, 2)
            }
            .background(Color.tvCard)
            .shadow(color: Color.black.opacity(0.035), radius: 10, x: 0, y: -4)
        }
        .ignoresSafeArea(.keyboard)
        .onAppear {
            selectedTab = deepLinkRouter.selectedTab
        }
        .onChange(of: deepLinkRouter.selectedTab) { _, newValue in
            withAnimation(.easeInOut(duration: 0.15)) {
                selectedTab = newValue
            }
        }
        .onChange(of: selectedTab) { _, newValue in
            deepLinkRouter.selectedTab = newValue
            symbolAnimationToken += 1
        }
    }
}

struct TabBarButton: View {
    let iconDefault: String
    let iconSelected: String
    let label: String
    let tag: Int
    @Binding var selectedTab: Int
    let animationToken: Int

    var isSelected: Bool { selectedTab == tag }

    var body: some View {
        Button {
            withAnimation(.easeInOut(duration: 0.15)) {
                selectedTab = tag
            }
            HapticManager.impact(.light)
        } label: {
            VStack(spacing: 4) {
                AnimatedSFSymbol(
                    isSelected ? iconSelected : iconDefault,
                    color: isSelected ? Color.tvPrimary : Color.tvGray400,
                    size: isSelected ? 21 : 20,
                    weight: isSelected ? .semibold : .regular,
                    trigger: isSelected ? animationToken : 0
                )
                    .frame(height: 24)

                Capsule()
                    .fill(isSelected ? Color.tvPrimary.opacity(0.9) : Color.clear)
                    .frame(width: isSelected ? 14 : 4, height: 3)
                    .animation(.easeInOut(duration: 0.16), value: isSelected)

                Text(label)
                    .font(.system(size: 10, weight: isSelected ? .semibold : .regular))
                    .foregroundStyle(isSelected ? Color.tvPrimary : Color.tvGray400)
                    .lineLimit(1)
                    .minimumScaleFactor(0.9)
                    .offset(y: -1)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }
}

#Preview {
    MainTabView()
        .environment(AuthManager())
        .environment(DeepLinkRouter())
        .environment(AppLanguageManager())
}

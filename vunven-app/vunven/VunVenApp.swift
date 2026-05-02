import SwiftUI
import GoogleSignIn

@main
struct VunVenApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @State private var authManager = AuthManager()
    @State private var deepLinkRouter = DeepLinkRouter()
    @State private var languageManager = AppLanguageManager()
    @State private var showSplash = true

    var body: some Scene {
        WindowGroup {
            ZStack {
                MainTabView()
                    .id(authManager.appReloadToken)
                    .environment(authManager)
                    .environment(deepLinkRouter)
                    .environment(languageManager)
                    .tint(Color.tvPrimary)
                    .onOpenURL { url in
                        // Handle Google Sign-In callback
                        GIDSignIn.sharedInstance.handle(url)

                        consumePendingShareHandoffIfNeeded()

                        // Handle deep links
                        if let deepLink = DeepLink.from(url: url) {
                            deepLinkRouter.handle(deepLink)
                        }
                    }
                    .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { userActivity in
                        if let url = userActivity.webpageURL,
                           let deepLink = DeepLink.from(url: url) {
                            deepLinkRouter.handle(deepLink)
                        }
                    }
                    .onReceive(NotificationCenter.default.publisher(for: .handleDeepLink)) { notification in
                        if let urlString = notification.userInfo?["url"] as? String,
                           !urlString.isEmpty {
                            AppDelegate.pendingPushDeepLinkFromLaunch = nil
                            openPushDeepLink(
                                urlString: urlString,
                                imageUrl: notification.userInfo?["imageUrl"] as? String
                            )
                        }
                    }
                    .onReceive(NotificationCenter.default.publisher(for: .pendingShareURLReceived)) { notification in
                        if let urlString = notification.userInfo?["url"] as? String, !urlString.isEmpty {
                            openSharedShopeeURL(urlString)
                        }
                    }
                    .fullScreenCover(item: $deepLinkRouter.pendingShopeeSharedLink) { payload in
                        ShopeeShareProcessingView(
                            originalURL: payload.originalURL,
                            autoOpenDestination: payload.autoOpenDestination
                        ) {
                            deepLinkRouter.clearPendingShopeeSharedLink()
                        }
                        .environment(authManager)
                    }
                    .fullScreenCover(item: $deepLinkRouter.pendingShortLinkRedirect) { payload in
                        ShortLinkRedirectView(shortURL: payload.shortURL) {
                            deepLinkRouter.clearPendingShortLinkRedirect()
                        }
                    }
                    .sheet(item: $deepLinkRouter.pendingCommunityPost) { payload in
                        CommunityPostDeepLinkSheet(
                            postId: payload.postId,
                            fallbackImageURL: payload.fallbackImageURL
                        ) {
                            deepLinkRouter.clearPendingCommunityPost()
                        }
                        .environment(authManager)
                        .environment(deepLinkRouter)
                    }
                    .sheet(item: $deepLinkRouter.pendingAnnouncement) { payload in
                        AnnouncementDeepLinkSheet(announcementId: payload.announcementId) {
                            deepLinkRouter.clearPendingAnnouncement()
                        }
                    }
                    .onChange(of: scenePhase) { _, newPhase in
                        if newPhase == .active {
                            consumePendingPushDeepLinkFromLaunchIfNeeded()
                            consumePendingShareURLFromLaunchIfNeeded()
                            consumePendingShareHandoffIfNeeded()
                        }
                    }

                if showSplash {
                    SplashView()
                        .transition(.opacity)
                        .zIndex(1)
                }

                if authManager.isPostLoginSyncing {
                    PostLoginLoadingView(message: authManager.postLoginSyncMessage)
                        .transition(.opacity)
                        .zIndex(2)
                }
            }
            .preferredColorScheme(.light)
            .task {
                consumePendingPushDeepLinkFromLaunchIfNeeded()
                consumePendingShareURLFromLaunchIfNeeded()
                consumePendingShareHandoffIfNeeded()
                try? await Task.sleep(for: .seconds(1.5))
                withAnimation(.easeOut(duration: 0.4)) {
                    showSplash = false
                }
            }
        }
    }

    @MainActor
    private func consumePendingPushDeepLinkFromLaunchIfNeeded() {
        guard let payload = AppDelegate.pendingPushDeepLinkFromLaunch else {
            return
        }

        AppDelegate.pendingPushDeepLinkFromLaunch = nil
        openPushDeepLink(urlString: payload.urlString, imageUrl: payload.imageUrl)
    }

    @MainActor
    private func consumePendingShareURLFromLaunchIfNeeded() {
        guard let urlString = AppDelegate.pendingShareURLFromLaunch, !urlString.isEmpty else {
            return
        }

        AppDelegate.pendingShareURLFromLaunch = nil
        openSharedShopeeURL(urlString)
    }

    @MainActor
    private func consumePendingShareHandoffIfNeeded() {
        guard deepLinkRouter.pendingShortLinkRedirect == nil,
              let payload = ShareHandoffStore.consumePendingShortLink() else {
            return
        }

        deepLinkRouter.selectedTab = 0
        if let originalURL = payload.originalURL, !originalURL.isEmpty {
            deepLinkRouter.pendingShortLinkRedirect = nil
            deepLinkRouter.pendingShopeeSharedLink = PendingShopeeSharedLink(originalURL: originalURL, autoOpenDestination: true)
        } else {
            deepLinkRouter.pendingShopeeSharedLink = nil
            deepLinkRouter.pendingShortLinkRedirect = PendingShortLinkRedirect(shortURL: payload.shortURL)
        }
    }

    @MainActor
    private func openSharedShopeeURL(_ urlString: String) {
        deepLinkRouter.selectedTab = 0
        deepLinkRouter.pendingShortLinkRedirect = nil
        deepLinkRouter.pendingShopeeSharedLink = PendingShopeeSharedLink(originalURL: urlString, autoOpenDestination: true)
    }

    @MainActor
    private func openPushDeepLink(urlString: String, imageUrl: String?) {
        guard let url = URL(string: urlString),
              let deepLink = DeepLink.from(url: url) else {
            return
        }

        if case .communityPost(let postId) = deepLink {
            deepLinkRouter.openCommunityPost(
                postId: postId,
                fallbackImageURL: imageUrl
            )
        } else {
            deepLinkRouter.handle(deepLink)
        }
    }
}

private struct PostLoginLoadingView: View {
    let message: String
    @State private var logoScale = 0.96

    var body: some View {
        ZStack {
            Color.white
                .ignoresSafeArea()

            VStack(spacing: 18) {
                Image(Config.logoAssetName)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 150)
                    .scaleEffect(logoScale)

                ProgressView()
                    .tint(Color.tvPrimary)
                    .scaleEffect(1.05)

                Text(message)
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Color.tvGray700)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 32)
            }
        }
        .onAppear {
            withAnimation(.easeInOut(duration: 0.9).repeatForever(autoreverses: true)) {
                logoScale = 1.02
            }
        }
    }
}

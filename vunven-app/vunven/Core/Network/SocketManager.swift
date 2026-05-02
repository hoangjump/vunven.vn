import Foundation
import SocketIO

/// Manages Socket.IO connections for Chat and Social Feed
@MainActor
final class VunVenSocketManager {
    static let shared = VunVenSocketManager()

    private var chatManager: SocketManager?
    private var chatSocket: SocketIOClient?

    private var feedManager: SocketManager?
    private var feedSocket: SocketIOClient?

    private init() {}

    // MARK: - Chat Socket

    func connectChat() -> SocketIOClient? {
        guard let token = KeychainService.shared.accessToken else { return nil }

        if chatSocket?.status == .connected { return chatSocket }

        chatManager = SocketManager(
            socketURL: URL(string: Config.socketBaseURL)!,
            config: [
                .log(false),
                .connectParams([
                    "token": token,
                    "brand": Config.brandId,
                    "sourceApp": Config.sourceApp
                ]),
                .extraHeaders([
                    "X-App-Brand": Config.brandId,
                    "X-Source-App": Config.sourceApp
                ]),
                .forceWebsockets(true),
                .secure(true),
            ]
        )

        chatSocket = chatManager?.socket(forNamespace: "/chat")
        chatSocket?.connect()
        return chatSocket
    }

    func disconnectChat() {
        chatSocket?.disconnect()
        chatSocket = nil
        chatManager = nil
    }

    // MARK: - Social Feed Socket

    func connectFeed() -> SocketIOClient? {
        guard let token = KeychainService.shared.accessToken else { return nil }

        if feedSocket?.status == .connected { return feedSocket }

        feedManager = SocketManager(
            socketURL: URL(string: Config.socketBaseURL)!,
            config: [
                .log(false),
                .connectParams([
                    "token": token,
                    "brand": Config.brandId,
                    "sourceApp": Config.sourceApp
                ]),
                .extraHeaders([
                    "X-App-Brand": Config.brandId,
                    "X-Source-App": Config.sourceApp
                ]),
                .forceWebsockets(true),
                .secure(true),
            ]
        )

        feedSocket = feedManager?.socket(forNamespace: "/social-feed")
        feedSocket?.connect()
        return feedSocket
    }

    func disconnectFeed() {
        feedSocket?.disconnect()
        feedSocket = nil
        feedManager = nil
    }

    func disconnectAll() {
        disconnectChat()
        disconnectFeed()
    }
}

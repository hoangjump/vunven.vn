import Foundation

struct UserService {
    func getProfile() async throws -> User {
        try await APIClient.shared.request(.me)
    }

    func getBalance() async throws -> CoinBalance {
        try await APIClient.shared.requestDirect(.balance)
    }

    func getRank() async throws -> UserRankInfo {
        try await APIClient.shared.request(.rank)
    }
}

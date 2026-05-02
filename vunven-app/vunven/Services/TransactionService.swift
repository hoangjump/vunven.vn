import Foundation

struct TransactionService {
    func getTransactions(page: Int = 1, limit: Int = 20, status: String? = nil) async throws -> [Transaction] {
        try await APIClient.shared.request(.transactions(page: page, limit: limit, status: status))
    }

    func getSummary() async throws -> CashbackSummary {
        try await APIClient.shared.request(.cashbackSummary)
    }
}

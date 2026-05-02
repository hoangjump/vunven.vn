import Foundation

struct TelegramBotStatus: Codable, Sendable {
    let linked: Bool
    let linkedEmail: String?
    let linkedName: String?
    let withdrawalOtpEnabled: Bool

    private enum CodingKeys: String, CodingKey {
        case linked
        case linkedEmail
        case linkedEmailSnake = "linked_email"
        case linkedName
        case linkedNameSnake = "linked_name"
        case withdrawalOtpEnabled
        case withdrawalOtpEnabledSnake = "withdrawal_otp_enabled"
    }

    init(linked: Bool, linkedEmail: String?, linkedName: String?, withdrawalOtpEnabled: Bool) {
        self.linked = linked
        self.linkedEmail = linkedEmail
        self.linkedName = linkedName
        self.withdrawalOtpEnabled = withdrawalOtpEnabled
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        linked = try container.decodeIfPresent(Bool.self, forKey: .linked) ?? false
        linkedEmail = try container.decodeIfPresent(String.self, forKey: .linkedEmail)
            ?? (try container.decodeIfPresent(String.self, forKey: .linkedEmailSnake))
        linkedName = try container.decodeIfPresent(String.self, forKey: .linkedName)
            ?? (try container.decodeIfPresent(String.self, forKey: .linkedNameSnake))
        withdrawalOtpEnabled = try container.decodeIfPresent(Bool.self, forKey: .withdrawalOtpEnabled)
            ?? (try container.decodeIfPresent(Bool.self, forKey: .withdrawalOtpEnabledSnake))
            ?? false
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(linked, forKey: .linked)
        try container.encodeIfPresent(linkedEmail, forKey: .linkedEmail)
        try container.encodeIfPresent(linkedName, forKey: .linkedName)
        try container.encode(withdrawalOtpEnabled, forKey: .withdrawalOtpEnabled)
    }
}

private struct TelegramOtpSettingsData: Codable, Sendable {
    let enabled: Bool
}

struct TelegramBotService {
    func getStatus() async throws -> TelegramBotStatus {
        try await APIClient.shared.request(.telegramBotStatus)
    }

    func verifyLinkToken(_ token: String) async throws {
        try await APIClient.shared.requestVoid(.telegramBotVerifyLinkToken(token))
    }

    func completeLink(token: String) async throws -> String {
        let response: APIResponse<String> = try await APIClient.shared.requestRaw(.telegramBotCompleteLink(token))
        if response.success {
            return response.message ?? "Liên kết Telegram thành công!"
        }
        throw APIError.clientError(response.message ?? response.error ?? "Không thể liên kết Telegram.")
    }

    func verifyCode(_ code: String) async throws -> String {
        let response: APIResponse<String> = try await APIClient.shared.requestRaw(.telegramBotVerifyCode(code))
        if response.success {
            return response.message ?? "Liên kết Telegram thành công!"
        }
        throw APIError.clientError(response.message ?? response.error ?? "Không thể liên kết Telegram.")
    }

    func updateOtpSettings(enabled: Bool) async throws -> Bool {
        let response: APIResponse<TelegramOtpSettingsData> = try await APIClient.shared.requestRaw(.telegramBotUpdateOtpSettings(enabled: enabled))
        if response.success {
            return response.data?.enabled ?? enabled
        }
        throw APIError.clientError(response.message ?? response.error ?? "Không thể cập nhật OTP đổi thưởng.")
    }

    func unlink() async throws -> String {
        let response: APIResponse<TelegramBotStatus> = try await APIClient.shared.requestRaw(.telegramBotUnlink)
        if response.success {
            return response.message ?? "Đã hủy liên kết Telegram thành công."
        }
        throw APIError.clientError(response.message ?? response.error ?? "Không thể hủy liên kết Telegram.")
    }
}

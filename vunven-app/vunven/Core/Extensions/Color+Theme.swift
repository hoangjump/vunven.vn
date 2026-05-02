import SwiftUI

extension Color {
    // Vun Ven warm organic palette
    static let tvPrimary = Color(red: 185/255, green: 104/255, blue: 58/255) // #B9683A
    static let tvPrimaryLight = Color(red: 253/255, green: 242/255, blue: 232/255) // #FDF2E8

    // Status colors
    static let tvSuccess = Color(red: 74/255, green: 124/255, blue: 89/255) // #4A7C59
    static let tvSuccessLight = Color(red: 237/255, green: 247/255, blue: 239/255)
    static let tvWarning = Color(red: 216/255, green: 141/255, blue: 61/255) // #D88D3D
    static let tvWarningLight = Color(red: 255/255, green: 247/255, blue: 235/255)
    static let tvDanger = Color(red: 239/255, green: 68/255, blue: 68/255) // #EF4444
    static let tvDangerLight = Color(red: 254/255, green: 242/255, blue: 242/255)
    static let tvInfo = Color(red: 59/255, green: 130/255, blue: 246/255) // #3B82F6

    // Neutral
    static let tvGray50 = Color(red: 249/255, green: 250/255, blue: 251/255)
    static let tvGray100 = Color(red: 243/255, green: 244/255, blue: 246/255)
    static let tvGray200 = Color(red: 229/255, green: 231/255, blue: 235/255)
    static let tvGray400 = Color(red: 156/255, green: 163/255, blue: 175/255)
    static let tvGray500 = Color(red: 107/255, green: 114/255, blue: 128/255)
    static let tvGray700 = Color(red: 55/255, green: 65/255, blue: 81/255)
    static let tvGray900 = Color(red: 17/255, green: 24/255, blue: 39/255)

    // Background
    static let tvBackground = Color(red: 255/255, green: 250/255, blue: 242/255)
    static let tvCard = Color.white

    // Rank badge colors
    static func rankColor(for code: String) -> Color {
        switch code {
        case "trainee": return .tvGray400
        case "expert": return .tvInfo
        case "elite": return .tvSuccess
        case "champion": return .purple
        case "master": return .tvPrimary
        default: return .tvGray400
        }
    }
}

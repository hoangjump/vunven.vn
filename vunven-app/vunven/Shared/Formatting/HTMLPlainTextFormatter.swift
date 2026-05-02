import Foundation

extension String {
    func htmlToPlainText() -> String {
        var text = self

        let lineBreakPatterns = [
            "(?i)<br\\s*/?>",
            "(?i)</p\\s*>",
            "(?i)</div\\s*>",
            "(?i)</li\\s*>"
        ]
        for pattern in lineBreakPatterns {
            text = text.replacingOccurrences(of: pattern, with: "\n", options: .regularExpression)
        }

        text = text.replacingOccurrences(of: "(?i)<p\\s*[^>]*>", with: "", options: .regularExpression)
        text = text.replacingOccurrences(of: "(?i)<li\\s*[^>]*>", with: "• ", options: .regularExpression)
        text = text.replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)

        let entities: [(String, String)] = [
            ("&nbsp;", " "),
            ("&amp;", "&"),
            ("&lt;", "<"),
            ("&gt;", ">"),
            ("&quot;", "\""),
            ("&#39;", "'"),
            ("&apos;", "'")
        ]
        for (entity, replacement) in entities {
            text = text.replacingOccurrences(of: entity, with: replacement)
        }

        text = text.replacingOccurrences(of: "[ \\t]+\\n", with: "\n", options: .regularExpression)
        text = text.replacingOccurrences(of: "\\n{3,}", with: "\n\n", options: .regularExpression)
        return text.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

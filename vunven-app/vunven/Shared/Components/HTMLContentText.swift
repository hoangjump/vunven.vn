import SwiftUI
import UIKit

struct HTMLContentText: View {
    @Environment(\.openURL) private var openURL
    let html: String
    var fontSize: CGFloat = 15
    var textColor: Color = .tvGray700
    var linkColor: Color = .tvPrimary
    var lineSpacing: CGFloat = 4

    @State private var height: CGFloat = 40

    var body: some View {
        HTMLTextView(
            html: html,
            fontSize: fontSize,
            textColor: UIColor(textColor),
            linkColor: UIColor(linkColor),
            lineSpacing: lineSpacing,
            height: $height
        ) { url in
            openURL(url)
        }
        .frame(maxWidth: .infinity, minHeight: height, alignment: .leading)
    }
}

private struct HTMLTextView: UIViewRepresentable {
    let html: String
    let fontSize: CGFloat
    let textColor: UIColor
    let linkColor: UIColor
    let lineSpacing: CGFloat
    @Binding var height: CGFloat
    let onOpenURL: (URL) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(onOpenURL: onOpenURL)
    }

    func makeUIView(context: Context) -> UITextView {
        let textView = UITextView()
        textView.isEditable = false
        textView.isSelectable = true
        textView.isScrollEnabled = false
        textView.backgroundColor = .clear
        textView.textContainerInset = .zero
        textView.textContainer.lineFragmentPadding = 0
        textView.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        textView.linkTextAttributes = [
            .foregroundColor: linkColor,
            .underlineStyle: NSUnderlineStyle.single.rawValue
        ]
        textView.delegate = context.coordinator
        return textView
    }

    func updateUIView(_ textView: UITextView, context: Context) {
        let attributed = html.htmlToAttributedString(
            fontSize: fontSize,
            textColor: textColor,
            linkColor: linkColor,
            lineSpacing: lineSpacing
        )

        if textView.attributedText != attributed {
            textView.attributedText = attributed
        }
        textView.linkTextAttributes = [
            .foregroundColor: linkColor,
            .underlineStyle: NSUnderlineStyle.single.rawValue
        ]

        DispatchQueue.main.async {
            let width = textView.bounds.width > 0 ? textView.bounds.width : 300
            let size = textView.sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude))
            if abs(height - size.height) > 1 {
                height = max(size.height, 24)
            }
        }
    }

    final class Coordinator: NSObject, UITextViewDelegate {
        let onOpenURL: (URL) -> Void

        init(onOpenURL: @escaping (URL) -> Void) {
            self.onOpenURL = onOpenURL
        }

        func textView(
            _ textView: UITextView,
            primaryActionFor textItem: UITextItem,
            defaultAction: UIAction
        ) -> UIAction? {
            guard case .link(let url) = textItem.content else {
                return defaultAction
            }

            return UIAction { [onOpenURL] _ in
                onOpenURL(url)
            }
        }
    }
}

private extension String {
    func htmlToAttributedString(
        fontSize: CGFloat,
        textColor: UIColor,
        linkColor: UIColor,
        lineSpacing: CGFloat
    ) -> NSAttributedString {
        let preparedHTML = """
        <html>
        <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
        body { font-family: -apple-system; font-size: \(fontSize)px; color: #333333; }
        a { color: #ff6b1a; text-decoration: underline; }
        p { margin: 0 0 10px 0; }
        </style>
        </head>
        <body>\(self)</body>
        </html>
        """

        guard let data = preparedHTML.data(using: .utf8),
              let parsed = try? NSMutableAttributedString(
                data: data,
                options: [
                    .documentType: NSAttributedString.DocumentType.html,
                    .characterEncoding: String.Encoding.utf8.rawValue
                ],
                documentAttributes: nil
              ) else {
            return NSAttributedString(string: htmlToPlainText())
        }

        parsed.normalizeAppearance(
            fontSize: fontSize,
            textColor: textColor,
            linkColor: linkColor,
            lineSpacing: lineSpacing
        )
        parsed.detectPlainLinks(linkColor: linkColor)
        return parsed.trimmedWhitespaceAndNewlines()
    }
}

private extension NSMutableAttributedString {
    func normalizeAppearance(
        fontSize: CGFloat,
        textColor: UIColor,
        linkColor: UIColor,
        lineSpacing: CGFloat
    ) {
        let fullRange = NSRange(location: 0, length: length)
        let paragraphStyle = NSMutableParagraphStyle()
        paragraphStyle.lineSpacing = lineSpacing
        paragraphStyle.paragraphSpacing = 8

        enumerateAttribute(.font, in: fullRange) { value, range, _ in
            let sourceFont = (value as? UIFont) ?? UIFont.systemFont(ofSize: fontSize)
            let traits = sourceFont.fontDescriptor.symbolicTraits
            var descriptor = UIFont.systemFont(ofSize: fontSize).fontDescriptor

            if traits.contains(.traitBold), let boldDescriptor = descriptor.withSymbolicTraits(.traitBold) {
                descriptor = boldDescriptor
            }
            if traits.contains(.traitItalic) {
                var italicTraits = descriptor.symbolicTraits
                italicTraits.insert(.traitItalic)
                if let italicDescriptor = descriptor.withSymbolicTraits(italicTraits) {
                descriptor = italicDescriptor
                }
            }

            addAttribute(.font, value: UIFont(descriptor: descriptor, size: fontSize), range: range)
        }

        addAttribute(.foregroundColor, value: textColor, range: fullRange)
        addAttribute(.paragraphStyle, value: paragraphStyle, range: fullRange)

        enumerateAttribute(.link, in: fullRange) { value, range, _ in
            guard value != nil else { return }
            addAttribute(.foregroundColor, value: linkColor, range: range)
            addAttribute(.underlineStyle, value: NSUnderlineStyle.single.rawValue, range: range)
        }
    }

    func detectPlainLinks(linkColor: UIColor) {
        guard let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue) else {
            return
        }

        let fullRange = NSRange(location: 0, length: string.utf16.count)
        detector.enumerateMatches(in: string, options: [], range: fullRange) { match, _, _ in
            guard let match, let url = match.url else { return }
            addAttribute(.link, value: url, range: match.range)
            addAttribute(.foregroundColor, value: linkColor, range: match.range)
            addAttribute(.underlineStyle, value: NSUnderlineStyle.single.rawValue, range: match.range)
        }
    }

    func trimmedWhitespaceAndNewlines() -> NSAttributedString {
        let mutable = NSMutableAttributedString(attributedString: self)
        while mutable.length > 0,
              let first = mutable.string.first,
              first.isWhitespace || first.isNewline {
            mutable.deleteCharacters(in: NSRange(location: 0, length: 1))
        }
        while mutable.length > 0,
              let last = mutable.string.last,
              last.isWhitespace || last.isNewline {
            mutable.deleteCharacters(in: NSRange(location: mutable.length - 1, length: 1))
        }
        return mutable
    }
}

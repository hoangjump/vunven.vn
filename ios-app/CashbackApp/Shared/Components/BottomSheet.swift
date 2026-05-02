import SwiftUI

// MARK: - Bottom Sheet Container
struct BottomSheetView<Content: View>: View {
    @Binding var isPresented: Bool
    let title: String
    let subtitle: String?
    let icon: String?
    let content: Content
    
    @State private var offset: CGFloat = 1000
    @State private var backgroundOpacity: Double = 0
    
    init(
        isPresented: Binding<Bool>,
        title: String,
        subtitle: String? = nil,
        icon: String? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self._isPresented = isPresented
        self.title = title
        self.subtitle = subtitle
        self.icon = icon
        self.content = content()
    }
    
    var body: some View {
        ZStack {
            // Backdrop
            Color.black
                .opacity(backgroundOpacity)
                .ignoresSafeArea()
                .onTapGesture {
                    dismiss()
                }
            
            // Sheet content
            VStack(spacing: 0) {
                Spacer()
                
                VStack(spacing: 0) {
                    // Drag indicator
                    RoundedRectangle(cornerRadius: 3)
                        .fill(Color.gray.opacity(0.4))
                        .frame(width: 40, height: 5)
                        .padding(.top, 12)
                        .padding(.bottom, 20)
                    
                    // Header
                    headerView
                    
                    // Content
                    content
                        .padding(.horizontal, 20)
                        .padding(.bottom, 34)
                }
                .background(
                    RoundedRectangle(cornerRadius: 24)
                        .fill(Color.white)
                        .shadow(color: .black.opacity(0.1), radius: 20, y: -5)
                )
                .offset(y: offset)
                .gesture(
                    DragGesture()
                        .onChanged { value in
                            if value.translation.height > 0 {
                                offset = value.translation.height
                            }
                        }
                        .onEnded { value in
                            if value.translation.height > 100 {
                                dismiss()
                            } else {
                                withAnimation(.spring(response: 0.3)) {
                                    offset = 0
                                }
                            }
                        }
                )
            }
        }
        .ignoresSafeArea()
        .onAppear {
            withAnimation(.spring(response: 0.4, dampingFraction: 0.8)) {
                offset = 0
                backgroundOpacity = 0.4
            }
        }
    }
    
    private var headerView: some View {
        VStack(spacing: 8) {
            if let icon = icon {
                ZStack {
                    Circle()
                        .fill(AppColors.primaryGradient)
                        .frame(width: 56, height: 56)
                    
                    Image(systemName: icon)
                        .font(.system(size: 24))
                        .foregroundColor(.white)
                }
                .padding(.bottom, 8)
            }
            
            HStack {
                Text(title)
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(AppColors.textPrimary)
                
                Spacer()
                
                Button {
                    dismiss()
                } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundColor(AppColors.textMuted)
                        .frame(width: 32, height: 32)
                        .background(
                            Circle()
                                .fill(AppColors.background)
                        )
                }
            }
            .padding(.horizontal, 20)
            
            if let subtitle = subtitle {
                Text(subtitle)
                    .font(.subheadline)
                    .foregroundColor(AppColors.textSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 20)
            }
        }
        .padding(.bottom, 20)
    }
    
    private func dismiss() {
        withAnimation(.spring(response: 0.3)) {
            offset = 1000
            backgroundOpacity = 0
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
            isPresented = false
        }
    }
}

// MARK: - Info Card for Sheets
struct InfoCard: View {
    let icon: String
    let title: String
    let items: [(String, String)]
    
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 8) {
                Image(systemName: icon)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundColor(AppColors.primary)
                
                Text(title)
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundColor(AppColors.textPrimary)
            }
            
            VStack(alignment: .leading, spacing: 10) {
                ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                    HStack(alignment: .top, spacing: 12) {
                        Text("\(index + 1)")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundColor(AppColors.primary)
                            .frame(width: 20, height: 20)
                            .background(
                                Circle()
                                    .fill(AppColors.primary.opacity(0.15))
                            )
                        
                        VStack(alignment: .leading, spacing: 2) {
                            Text(item.0)
                                .font(.system(size: 14, weight: .medium))
                                .foregroundColor(AppColors.textPrimary)
                            
                            if !item.1.isEmpty {
                                Text(item.1)
                                    .font(.system(size: 12, design: .monospaced))
                                    .foregroundColor(AppColors.textSecondary)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 4)
                                    .background(
                                        RoundedRectangle(cornerRadius: 6)
                                            .fill(AppColors.background)
                                    )
                            }
                        }
                        
                        Spacer()
                    }
                }
            }
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 16)
                .fill(AppColors.cardBackground)
                .overlay(
                    RoundedRectangle(cornerRadius: 16)
                        .stroke(AppColors.border, lineWidth: 1)
                )
        )
    }
}

// MARK: - Token Display Card
struct TokenCard: View {
    let token: String
    let onRefresh: () -> Void
    let onCopy: () -> Void
    
    var body: some View {
        VStack(spacing: 12) {
            HStack {
                Text("API Token")
                    .font(.system(size: 14, weight: .medium))
                    .foregroundColor(AppColors.textSecondary)
                
                Spacer()
                
                Button(action: onRefresh) {
                    HStack(spacing: 4) {
                        Image(systemName: "arrow.clockwise")
                            .font(.system(size: 12))
                        Text("Tạo mới")
                            .font(.system(size: 13, weight: .medium))
                    }
                    .foregroundColor(AppColors.primary)
                }
            }
            
            HStack {
                Text(maskedToken)
                    .font(.system(size: 14, design: .monospaced))
                    .foregroundColor(AppColors.success)
                
                Spacer()
                
                Button(action: onCopy) {
                    Image(systemName: "doc.on.doc")
                        .font(.system(size: 14))
                        .foregroundColor(AppColors.textMuted)
                }
            }
            .padding(14)
            .background(
                RoundedRectangle(cornerRadius: 12)
                    .fill(Color(hex: "1a1a2e"))
            )
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 16)
                .fill(AppColors.cardBackground)
                .overlay(
                    RoundedRectangle(cornerRadius: 16)
                        .stroke(AppColors.border, lineWidth: 1)
                )
        )
    }
    
    private var maskedToken: String {
        guard token.count > 16 else { return token }
        let prefix = String(token.prefix(8))
        let suffix = String(token.suffix(8))
        let dots = String(repeating: "•", count: min(24, token.count - 16))
        return "\(prefix)\(dots)\(suffix)"
    }
}

// MARK: - Destructive Action Button
struct DestructiveButton: View {
    let title: String
    let icon: String
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            HStack(spacing: 8) {
                Image(systemName: icon)
                    .font(.system(size: 14, weight: .medium))
                Text(title)
                    .font(.system(size: 15, weight: .medium))
            }
            .foregroundColor(AppColors.error)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 14)
            .background(
                RoundedRectangle(cornerRadius: 12)
                    .fill(AppColors.error.opacity(0.1))
                    .overlay(
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(AppColors.error.opacity(0.3), lineWidth: 1)
                    )
            )
        }
    }
}

// MARK: - Alert Modal
struct AlertModal: View {
    @Binding var isPresented: Bool
    let icon: String
    let iconColor: Color
    let title: String
    let message: String
    let primaryButtonTitle: String
    let primaryButtonAction: () -> Void
    let secondaryButtonTitle: String?
    let isDestructive: Bool
    
    @State private var scale: CGFloat = 0.8
    @State private var opacity: Double = 0
    
    init(
        isPresented: Binding<Bool>,
        icon: String,
        iconColor: Color = AppColors.primary,
        title: String,
        message: String,
        primaryButtonTitle: String,
        primaryButtonAction: @escaping () -> Void,
        secondaryButtonTitle: String? = "Hủy",
        isDestructive: Bool = false
    ) {
        self._isPresented = isPresented
        self.icon = icon
        self.iconColor = iconColor
        self.title = title
        self.message = message
        self.primaryButtonTitle = primaryButtonTitle
        self.primaryButtonAction = primaryButtonAction
        self.secondaryButtonTitle = secondaryButtonTitle
        self.isDestructive = isDestructive
    }
    
    var body: some View {
        ZStack {
            Color.black.opacity(opacity * 0.5)
                .ignoresSafeArea()
                .onTapGesture {
                    dismiss()
                }
            
            VStack(spacing: 20) {
                // Icon
                ZStack {
                    Circle()
                        .fill(iconColor.opacity(0.15))
                        .frame(width: 64, height: 64)
                    
                    Image(systemName: icon)
                        .font(.system(size: 28))
                        .foregroundColor(iconColor)
                }
                
                // Content
                VStack(spacing: 8) {
                    Text(title)
                        .font(.system(size: 18, weight: .bold))
                        .foregroundColor(AppColors.textPrimary)
                        .multilineTextAlignment(.center)
                    
                    Text(message)
                        .font(.subheadline)
                        .foregroundColor(AppColors.textSecondary)
                        .multilineTextAlignment(.center)
                }
                
                // Buttons
                VStack(spacing: 12) {
                    Button(action: {
                        primaryButtonAction()
                        dismiss()
                    }) {
                        Text(primaryButtonTitle)
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(
                                RoundedRectangle(cornerRadius: 12)
                                    .fill(isDestructive ? AppColors.error : AppColors.primaryGradient)
                            )
                    }
                    
                    if let secondaryTitle = secondaryButtonTitle {
                        Button(action: dismiss) {
                            Text(secondaryTitle)
                                .font(.system(size: 16, weight: .medium))
                                .foregroundColor(AppColors.textSecondary)
                        }
                    }
                }
            }
            .padding(24)
            .background(
                RoundedRectangle(cornerRadius: 24)
                    .fill(AppColors.cardBackground)
                    .shadow(color: .black.opacity(0.15), radius: 20)
            )
            .padding(.horizontal, 40)
            .scaleEffect(scale)
            .opacity(opacity)
        }
        .onAppear {
            withAnimation(.spring(response: 0.4, dampingFraction: 0.7)) {
                scale = 1
                opacity = 1
            }
        }
    }
    
    private func dismiss() {
        withAnimation(.easeOut(duration: 0.2)) {
            scale = 0.8
            opacity = 0
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
            isPresented = false
        }
    }
}

// MARK: - Success Toast
struct SuccessToast: View {
    let message: String
    @Binding var isPresented: Bool
    
    @State private var offset: CGFloat = -100
    
    var body: some View {
        if isPresented {
            VStack {
                HStack(spacing: 12) {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 20))
                        .foregroundColor(AppColors.success)
                    
                    Text(message)
                        .font(.system(size: 14, weight: .medium))
                        .foregroundColor(AppColors.textPrimary)
                    
                    Spacer()
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 14)
                .background(
                    RoundedRectangle(cornerRadius: 12)
                        .fill(AppColors.cardBackground)
                        .shadow(color: .black.opacity(0.1), radius: 10, y: 5)
                )
                .padding(.horizontal, 20)
                .offset(y: offset)
                
                Spacer()
            }
            .padding(.top, 50)
            .onAppear {
                withAnimation(.spring(response: 0.4, dampingFraction: 0.7)) {
                    offset = 0
                }
                DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
                    withAnimation(.easeOut(duration: 0.3)) {
                        offset = -100
                    }
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                        isPresented = false
                    }
                }
            }
        }
    }
}

#Preview("Bottom Sheet") {
    ZStack {
        Color.gray.opacity(0.3)
        
        BottomSheetView(
            isPresented: .constant(true),
            title: "iPhone Shortcuts",
            subtitle: "Tạo affiliate link nhanh từ iPhone mà không cần mở app"
        ) {
            VStack(spacing: 16) {
                TokenCard(
                    token: "265ade10-xxxx-xxxx-xxxx-b3e9c192",
                    onRefresh: {},
                    onCopy: {}
                )
                
                InfoCard(
                    icon: "square.and.arrow.up",
                    title: "Cách sử dụng với iPhone Shortcuts:",
                    items: [
                        ("Tạo Shortcut mới → Get Contents of URL", ""),
                        ("URL:", "https://api.vunven.vn/api/v1/shortcut/generate-link"),
                        ("Method:", "POST"),
                        ("Headers:", "X-API-Token: [token]"),
                        ("Body (JSON):", "{\"url\": \"[link shopee]\"}")
                    ]
                )
                
                DestructiveButton(
                    title: "Hủy token hiện tại",
                    icon: "xmark.circle",
                    action: {}
                )
            }
        }
    }
}

#Preview("Alert Modal") {
    AlertModal(
        isPresented: .constant(true),
        icon: "exclamationmark.triangle.fill",
        iconColor: AppColors.warning,
        title: "Xác nhận xóa?",
        message: "Bạn có chắc chắn muốn hủy token này không? Hành động này không thể hoàn tác.",
        primaryButtonTitle: "Xóa token",
        primaryButtonAction: {},
        isDestructive: true
    )
}

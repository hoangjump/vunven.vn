# VunVen - iOS App

Ứng dụng hoàn tiền mua sắm cho iOS, giúp người dùng nhận hạt gạo thưởng khi mua sắm tại Shopee, TikTok Shop và Lazada.

## 📱 Tính năng

### Đã triển khai
- ✅ Đăng nhập/Đăng ký
- ✅ Dashboard hiển thị số dư và giao dịch gần đây
- ✅ Hệ thống xác thực (JWT token)
- ✅ Lưu trữ an toàn với Keychain
- ✅ Tự động refresh token
- ✅ Mạng offline detection

### Dự kiến triển khai
- ⏳ Tạo link affiliate cho Shopee, TikTok Shop, Lazada
- ⏳ Lịch sử giao dịch chi tiết
- ⏳ Đổi thưởng về tài khoản ngân hàng
- ⏳ Quản lý tài khoản ngân hàng
- ⏳ Hệ thống giới thiệu bạn bè (Referral)
- ⏳ Thống kê chi tiết (Analytics)
- ⏳ Thông báo đẩy (Push Notifications)
- ⏳ Xác thực sinh trắc học (FaceID/TouchID)

## 🏗️ Kiến trúc dự án

```
CashbackApp/
├── App/                          # Entry point và cấu hình chính
│   ├── CashbackApp.swift         # Main app
│   └── Config.swift              # Cấu hình app
│
├── Core/                         # Tầng Core - không phụ thuộc business logic
│   ├── Network/                  # Xử lý networking
│   │   ├── APIClient.swift       # HTTP client
│   │   ├── APIEndpoint.swift     # Định nghĩa endpoints
│   │   ├── APIError.swift        # Error handling
│   │   ├── APIResponse.swift     # Response models
│   │   └── NetworkMonitor.swift # Network monitoring
│   │
│   ├── Auth/                     # Xử lý xác thực
│   │   ├── AuthManager.swift     # Auth state management
│   │   ├── KeychainService.swift # Secure storage
│   │   └── BiometricAuth.swift   # Biometric authentication
│   │
│   ├── Extensions/               # Extensions
│   │   ├── View+Extensions.swift
│   │   ├── String+Extensions.swift
│   │   ├── Date+Extensions.swift
│   │   └── Decimal+Extensions.swift
│   │
│   └── DI/                       # Dependency Injection
│       └── Container.swift       # Service container
│
├── Shared/                       # Tầng chia sẻ - reusable
│   ├── Models/                   # Data models
│   │   ├── User.swift
│   │   ├── Transaction.swift
│   │   ├── Merchant.swift
│   │   ├── Rank.swift
│   │   ├── BankAccount.swift
│   │   ├── Notification.swift
│   │   ├── ShortURL.swift
│   │   └── Withdrawal.swift
│   │
│   ├── Services/                 # Business logic services
│   │   ├── AuthService.swift
│   │   └── Services.swift        # All other services
│   │
│   ├── Components/               # Reusable UI components
│   │   ├── PrimaryButton.swift
│   │   ├── CustomTextField.swift
│   │   ├── LoadingView.swift
│   │   └── ErrorView.swift
│   │
│   └── Utils/                    # Utilities
│       ├── Constants.swift
│       └── Validators.swift
│
└── Features/                     # Tầng Features - các màn hình
    ├── Auth/
    │   └── Login/
    │       ├── LoginView.swift
    │       └── LoginViewModel.swift
    │
    ├── Dashboard/
    │   ├── DashboardView.swift
    │   └── DashboardViewModel.swift
    │
    ├── Transactions/             # (Dự kiến)
    ├── LinkGenerator/            # (Dự kiến)
    ├── Withdrawal/               # (Dự kiến)
    ├── Referral/                 # (Dự kiến)
    └── Profile/                  # (Dự kiến)
```

## 🚀 Cách xây dựng dự án

### Yêu cầu
- Xcode 15.0 trở lên
- iOS 17.0 trở lên
- Swift 5.9 trở lên
- CocoaPods (cho các dependencies bên thứ 3 nếu cần)

### Các bước xây dựng

1. **Clone repository**
   ```bash
   git clone <repository-url>
   cd vunven.vn/ios-app
   ```

2. **Mở dự án trong Xcode**
   ```bash
   open CashbackApp.xcodeproj
   # Hoặc
   xcodebuild -project CashbackApp.xcodeproj
   ```

3. **Cấu hình API Endpoint**
   
   Chỉnh sửa `CashbackApp/App/Config.swift`:
   ```swift
   enum Config {
       static let apiBaseURL = "https://your-api-domain.com/api/v1"
   }
   ```

4. **Build và chạy**
   ```bash
   # Build cho Simulator
   xcodebuild -scheme CashbackApp -sdk iphonesimulator -destination 'platform=iOS Simulator,name=iPhone 15'
   
   # Build cho thiết bị thật
   xcodebuild -scheme CashbackApp -sdk iphoneos
   ```

### Xây dựng từ terminal

```bash
# Clean build
xcodebuild clean

# Build
xcodebuild -project CashbackApp.xcodeproj \
    -scheme CashbackApp \
    -configuration Debug \
    -derivedDataPath ./build \
    CODE_SIGNING_ALLOWED=NO

# Chạy tests (nếu có)
xcodebuild test -project CashbackApp.xcodeproj \
    -scheme CashbackApp \
    -destination 'platform=iOS Simulator,name=iPhone 15'
```

## 📝 Cấu hình

### Environment Variables
Tất cả cấu hình được đặt trong `Config.swift`:

- `apiBaseURL`: Base URL của API backend
- `environment`: Môi trường (development/staging/production)

### Info.plist
Các quyền truy cập cần thiết:
- Camera: Quét mã QR
- Photo Library: Tải ảnh đại diện
- Network: Truy cập API

## 🔐 Bảo mật

- Tokens được lưu trữ an toàn trong iOS Keychain
- Hỗ trợ biometric authentication (FaceID/TouchID)
- Tự động refresh token trước khi hết hạn
- Mã hóa dữ liệu nhạy cảm

## 🧪 Testing

### Unit Tests
```bash
xcodebuild test -scheme CashbackApp -destination 'platform=iOS Simulator,name=iPhone 15'
```

### UI Tests
```bash
xcodebuild test -scheme CashbackApp -destination 'platform=iOS Simulator,name=iPhone 15' -only-testing:CashbackAppUITests
```

## 📦 Dependencies

Dự án hiện tại sử dụng native Swift libraries. Nếu cần thêm dependencies:

```bash
# Sử dụng Swift Package Manager
# File > Add Packages... trong Xcode

# Hoặc CocoaPods (đã được thiết lập sẵn)
pod install
```

## 🎨 Design System

### Colors
- Primary: Blue (#007AFF)
- Success: Green (#34C759)
- Warning: Orange (#FF9500)
- Error: Red (#FF3B30)

### Typography
- Headline: Bold, 28pt
- Title: Semibold, 22pt
- Body: Regular, 17pt
- Caption: Regular, 12pt

### Components
- Corner radius: 12pt
- Button height: 50pt
- Icon size: 24pt

## 📱 Screenshots

### Login Screen
- Form đăng nhập với email/password
- Social login (Google, Facebook)
- Đường dẫn đến màn hình đăng ký

### Dashboard Screen
- Hiển thị số dư khả dụng
- Giao dịch gần đây
- Quick actions (Tạo link Shopee, TikTok, Lazada)
- Thông tin người dùng

## 🔄 Tích hợp Backend

### API Endpoints
Xem `API.md` để biết đầy đủ API endpoints.

### Authentication Flow
1. Đăng nhập → Nhận access token và refresh token
2. Lưu tokens vào Keychain
3. Tự động refresh khi token sắp hết hạn
4. Logout → Xóa tokens và user data

## 📄 License

Copyright © 2026 Hoàn Tiền. All rights reserved.

## 👥 Contributors

- Development Team

## 📞 Liên hệ

Nếu bạn có bất kỳ câu hỏi hoặc vấn đề nào, vui lòng tạo issue trong repository.

---

**Lưu ý:** Đây là phiên bản MVP (Minimum Viable Product) với các tính năng cốt lõi. Các tính năng nâng cao sẽ được thêm vào trong các bản phát hành tiếp theo.
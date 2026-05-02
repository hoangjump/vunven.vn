# 🏗️ Architecture - iOS App

## Overview

iOS app sử dụng **MVVM + Clean Architecture** với **SwiftUI**.

```
┌─────────────────────────────────────────────────────────────────┐
│                         PRESENTATION                             │
│    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐        │
│    │    View     │◄───│  ViewModel  │◄───│   Router    │        │
│    │  (SwiftUI)  │    │(@Published) │    │ (Navigator) │        │
│    └─────────────┘    └──────┬──────┘    └─────────────┘        │
├──────────────────────────────┼──────────────────────────────────┤
│                         DOMAIN                                   │
│    ┌─────────────┐    ┌──────▼──────┐    ┌─────────────┐        │
│    │   Models    │◄───│  Use Cases  │◄───│ Protocols   │        │
│    │  (Entities) │    │  (Business) │    │(Interfaces) │        │
│    └─────────────┘    └──────┬──────┘    └─────────────┘        │
├──────────────────────────────┼──────────────────────────────────┤
│                           DATA                                   │
│    ┌─────────────┐    ┌──────▼──────┐    ┌─────────────┐        │
│    │    DTOs     │◄───│ Repository  │◄───│  API Client │        │
│    │ (Responses) │    │   (Impl)    │    │ (Network)   │        │
│    └─────────────┘    └─────────────┘    └─────────────┘        │
├─────────────────────────────────────────────────────────────────┤
│                       INFRASTRUCTURE                             │
│    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐        │
│    │  Keychain   │    │ UserDefaults│    │   Cache     │        │
│    │  (Tokens)   │    │  (Settings) │    │  (Images)   │        │
│    └─────────────┘    └─────────────┘    └─────────────┘        │
└─────────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
CashbackApp/
├── App/
│   ├── CashbackApp.swift           # @main entry point
│   ├── AppDelegate.swift           # Push notifications, lifecycle
│   └── AppState.swift              # Global app state
│
├── Core/
│   ├── Network/
│   │   ├── APIClient.swift         # URLSession wrapper
│   │   ├── APIEndpoint.swift       # Endpoint definitions
│   │   ├── APIError.swift          # Error types
│   │   ├── APIResponse.swift       # Generic response wrapper
│   │   └── NetworkMonitor.swift    # Connectivity observer
│   │
│   ├── Auth/
│   │   ├── AuthManager.swift       # Auth state management
│   │   ├── KeychainService.swift   # Secure token storage
│   │   ├── TokenRefresher.swift    # Auto refresh logic
│   │   └── BiometricAuth.swift     # Face ID / Touch ID
│   │
│   ├── DI/
│   │   └── Container.swift         # Dependency injection container
│   │
│   └── Extensions/
│       ├── View+Extensions.swift
│       ├── String+Extensions.swift
│       ├── Date+Extensions.swift
│       └── Decimal+Extensions.swift
│
├── Features/
│   ├── Auth/
│   │   ├── Login/
│   │   │   ├── LoginView.swift
│   │   │   └── LoginViewModel.swift
│   │   ├── Register/
│   │   │   ├── RegisterView.swift
│   │   │   └── RegisterViewModel.swift
│   │   └── ForgotPassword/
│   │       ├── ForgotPasswordView.swift
│   │       └── ForgotPasswordViewModel.swift
│   │
│   ├── Dashboard/
│   │   ├── DashboardView.swift
│   │   ├── DashboardViewModel.swift
│   │   └── Components/
│   │       ├── BalanceCard.swift
│   │       ├── QuickActionsGrid.swift
│   │       └── RecentTransactions.swift
│   │
│   ├── Transactions/
│   │   ├── TransactionListView.swift
│   │   ├── TransactionListViewModel.swift
│   │   ├── TransactionDetailView.swift
│   │   └── TransactionDetailViewModel.swift
│   │
│   ├── LinkGenerator/
│   │   ├── LinkGeneratorView.swift
│   │   ├── LinkGeneratorViewModel.swift
│   │   └── LinkHistoryView.swift
│   │
│   ├── Withdrawal/
│   │   ├── WithdrawalView.swift
│   │   ├── WithdrawalViewModel.swift
│   │   └── WithdrawalHistoryView.swift
│   │
│   ├── Referral/
│   │   ├── ReferralView.swift
│   │   └── ReferralViewModel.swift
│   │
│   ├── Profile/
│   │   ├── ProfileView.swift
│   │   ├── ProfileViewModel.swift
│   │   ├── EditProfileView.swift
│   │   └── BankAccountsView.swift
│   │
│   ├── Notifications/
│   │   ├── NotificationListView.swift
│   │   └── NotificationListViewModel.swift
│   │
│   └── Settings/
│       ├── SettingsView.swift
│       └── SettingsViewModel.swift
│
├── Shared/
│   ├── Components/
│   │   ├── LoadingView.swift
│   │   ├── ErrorView.swift
│   │   ├── EmptyStateView.swift
│   │   ├── PrimaryButton.swift
│   │   ├── SecondaryButton.swift
│   │   ├── CustomTextField.swift
│   │   ├── SecureTextField.swift
│   │   ├── AvatarView.swift
│   │   └── StatusBadge.swift
│   │
│   ├── Models/
│   │   ├── User.swift
│   │   ├── Transaction.swift
│   │   ├── Merchant.swift
│   │   ├── Withdrawal.swift
│   │   ├── BankAccount.swift
│   │   ├── Notification.swift
│   │   ├── Rank.swift
│   │   └── ShortURL.swift
│   │
│   ├── Services/
│   │   ├── AuthService.swift
│   │   ├── UserService.swift
│   │   ├── CashbackService.swift
│   │   ├── WithdrawalService.swift
│   │   ├── LinkService.swift
│   │   ├── ReferralService.swift
│   │   └── NotificationService.swift
│   │
│   └── Utils/
│       ├── Constants.swift
│       ├── Formatters.swift
│       ├── Validators.swift
│       └── Logger.swift
│
├── Resources/
│   ├── Assets.xcassets/
│   │   ├── Colors/
│   │   ├── Images/
│   │   └── AppIcon.appiconset/
│   ├── Localizable.strings
│   ├── Localizable.stringsdict
│   └── LaunchScreen.storyboard
│
└── Tests/
    ├── UnitTests/
    │   ├── ViewModels/
    │   ├── Services/
    │   └── Utils/
    └── UITests/
        └── Flows/
```

---

## Layer Details

### Presentation Layer

**View (SwiftUI)**
- Pure UI, no business logic
- Binds to ViewModel via `@StateObject` / `@ObservedObject`
- Uses `@Environment` for shared state
- Composition of smaller components

**ViewModel (ObservableObject)**
- Contains presentation logic
- Exposes `@Published` properties
- Calls Services/UseCases
- Handles loading/error states
- Marked with `@MainActor`

```swift
@MainActor
final class DashboardViewModel: ObservableObject {
    // State
    @Published var user: User?
    @Published var transactions: [Transaction] = []
    @Published var isLoading = false
    @Published var error: Error?
    
    // Dependencies
    private let userService: UserServiceProtocol
    private let cashbackService: CashbackServiceProtocol
    
    // Init with DI
    init(
        userService: UserServiceProtocol = Container.shared.userService,
        cashbackService: CashbackServiceProtocol = Container.shared.cashbackService
    ) {
        self.userService = userService
        self.cashbackService = cashbackService
    }
    
    // Actions
    func loadData() async {
        isLoading = true
        defer { isLoading = false }
        
        do {
            async let userTask = userService.getProfile()
            async let transactionsTask = cashbackService.getTransactions(limit: 5)
            
            let (user, transactions) = try await (userTask, transactionsTask)
            self.user = user
            self.transactions = transactions
        } catch {
            self.error = error
        }
    }
}
```

### Domain Layer

**Models (Entities)**
- Pure Swift structs
- Codable for JSON parsing
- Identifiable for SwiftUI lists
- Business rules encapsulated

```swift
struct User: Codable, Identifiable {
    let id: Int
    let email: String
    let fullName: String?
    let balance: Decimal
    let rank: Rank?
    
    var displayName: String {
        fullName ?? email.components(separatedBy: "@").first ?? "User"
    }
    
    var canWithdraw: Bool {
        balance >= 50000
    }
}
```

**Protocols (Interfaces)**
- Define contracts for services
- Enable dependency injection
- Make testing easier

```swift
protocol UserServiceProtocol {
    func getProfile() async throws -> User
    func updateProfile(fullName: String?, phone: String?) async throws -> User
}
```

### Data Layer

**Services**
- Implement domain protocols
- Call APIClient
- Transform DTOs to Domain models

```swift
final class UserService: UserServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func getProfile() async throws -> User {
        let response: APIResponse<UserDTO> = try await apiClient.request(.getProfile)
        guard let data = response.data else {
            throw APIError.noData
        }
        return data.toDomain()
    }
}
```

**DTOs (Data Transfer Objects)**
- Match API response structure
- Convert to domain models

```swift
struct UserDTO: Codable {
    let user_id: Int
    let email: String
    let full_name: String?
    let balance: String  // API returns string
    
    func toDomain() -> User {
        User(
            id: user_id,
            email: email,
            fullName: full_name,
            balance: Decimal(string: balance) ?? 0
        )
    }
}
```

### Infrastructure Layer

**Keychain Service**
- Secure storage for tokens
- Uses KeychainAccess library

**UserDefaults**
- Non-sensitive preferences
- App settings

**Cache**
- Image caching (Kingfisher)
- API response caching (optional)

---

## Dependency Injection

Simple DI container:

```swift
final class Container {
    static let shared = Container()
    
    // Core
    lazy var apiClient = APIClient.shared
    lazy var keychainService = KeychainService.shared
    lazy var authManager = AuthManager.shared
    
    // Services
    lazy var authService: AuthServiceProtocol = AuthService(apiClient: apiClient)
    lazy var userService: UserServiceProtocol = UserService(apiClient: apiClient)
    lazy var cashbackService: CashbackServiceProtocol = CashbackService(apiClient: apiClient)
    lazy var withdrawalService: WithdrawalServiceProtocol = WithdrawalService(apiClient: apiClient)
    lazy var linkService: LinkServiceProtocol = LinkService(apiClient: apiClient)
    lazy var referralService: ReferralServiceProtocol = ReferralService(apiClient: apiClient)
    lazy var notificationService: NotificationServiceProtocol = NotificationService(apiClient: apiClient)
    
    private init() {}
    
    // For testing
    #if DEBUG
    func reset() {
        // Reset all lazy properties
    }
    #endif
}
```

Usage in ViewModel:

```swift
class LoginViewModel: ObservableObject {
    private let authService: AuthServiceProtocol
    
    init(authService: AuthServiceProtocol = Container.shared.authService) {
        self.authService = authService
    }
}
```

---

## Navigation

Using NavigationStack (iOS 16+) with enum-based routes:

```swift
// Routes definition
enum Route: Hashable {
    case transactionDetail(Transaction)
    case withdrawal
    case referral
    case editProfile
    case bankAccounts
    case settings
}

// Router
@MainActor
final class Router: ObservableObject {
    @Published var path = NavigationPath()
    
    func navigate(to route: Route) {
        path.append(route)
    }
    
    func pop() {
        path.removeLast()
    }
    
    func popToRoot() {
        path.removeLast(path.count)
    }
}

// Usage in View
struct ContentView: View {
    @StateObject private var router = Router()
    
    var body: some View {
        NavigationStack(path: $router.path) {
            DashboardView()
                .navigationDestination(for: Route.self) { route in
                    switch route {
                    case .transactionDetail(let transaction):
                        TransactionDetailView(transaction: transaction)
                    case .withdrawal:
                        WithdrawalView()
                    // ... other routes
                    }
                }
        }
        .environmentObject(router)
    }
}
```

---

## State Management

### Global State (AppState)

```swift
@MainActor
final class AppState: ObservableObject {
    @Published var isAuthenticated = false
    @Published var currentUser: User?
    @Published var unreadNotificationCount = 0
    
    private let authManager: AuthManager
    
    init(authManager: AuthManager = .shared) {
        self.authManager = authManager
        self.isAuthenticated = authManager.isAuthenticated
    }
    
    func login(user: User, tokens: AuthTokens) async throws {
        try await authManager.saveTokens(tokens)
        self.currentUser = user
        self.isAuthenticated = true
    }
    
    func logout() async {
        await authManager.clearTokens()
        self.currentUser = nil
        self.isAuthenticated = false
    }
}

// Usage
@main
struct CashbackApp: App {
    @StateObject private var appState = AppState()
    
    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(appState)
        }
    }
}
```

### Local State (ViewModel)

Each screen has its own ViewModel:

```swift
@MainActor
final class TransactionListViewModel: ObservableObject {
    @Published var transactions: [Transaction] = []
    @Published var selectedStatus: TransactionStatus?
    @Published var isLoading = false
    @Published var hasMorePages = true
    
    private var currentPage = 1
    private let pageSize = 20
}
```

---

## Error Handling

### Error Types

```swift
enum AppError: LocalizedError {
    case network(NetworkError)
    case api(APIError)
    case validation(ValidationError)
    case auth(AuthError)
    
    var errorDescription: String? {
        switch self {
        case .network(let error): return error.localizedDescription
        case .api(let error): return error.localizedDescription
        case .validation(let error): return error.localizedDescription
        case .auth(let error): return error.localizedDescription
        }
    }
}

enum NetworkError: LocalizedError {
    case noInternet
    case timeout
    case serverUnreachable
    
    var errorDescription: String? {
        switch self {
        case .noInternet: return "Không có kết nối mạng"
        case .timeout: return "Kết nối quá thời gian"
        case .serverUnreachable: return "Không thể kết nối đến server"
        }
    }
}
```

### Error View Component

```swift
struct ErrorView: View {
    let error: Error
    let retryAction: () -> Void
    
    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "exclamationmark.triangle")
                .font(.system(size: 48))
                .foregroundColor(.orange)
            
            Text(error.localizedDescription)
                .multilineTextAlignment(.center)
            
            Button("Thử lại", action: retryAction)
                .buttonStyle(.borderedProminent)
        }
        .padding()
    }
}
```

---

## Testing Strategy

### Unit Tests

- ViewModels: Test state changes, actions
- Services: Mock APIClient, test business logic
- Utils: Test helpers, formatters, validators

```swift
final class LoginViewModelTests: XCTestCase {
    var sut: LoginViewModel!
    var mockAuthService: MockAuthService!
    
    override func setUp() {
        mockAuthService = MockAuthService()
        sut = LoginViewModel(authService: mockAuthService)
    }
    
    func testLogin_success() async {
        mockAuthService.loginResult = .success(mockAuthResponse)
        
        await sut.login(email: "test@test.com", password: "123456")
        
        XCTAssertTrue(sut.isLoggedIn)
        XCTAssertFalse(sut.isLoading)
        XCTAssertNil(sut.error)
    }
    
    func testLogin_invalidEmail() async {
        await sut.login(email: "invalid", password: "123456")
        
        XCTAssertFalse(sut.isLoggedIn)
        XCTAssertTrue(sut.showError)
        XCTAssertEqual(sut.errorMessage, "Email không hợp lệ")
    }
}
```

### UI Tests

- Critical flows: Login, Register, Withdrawal
- Navigation: Tab switching, deep links
- Edge cases: Empty states, error states

---

## Security

### Token Security

- Store in Keychain (not UserDefaults)
- Auto-clear on logout
- Refresh before expiration

### Network Security

- HTTPS only (ATS enabled)
- Certificate pinning (production)
- No sensitive data in logs

### Code Security

- No hardcoded secrets
- Use xcconfig for environment variables
- Obfuscate sensitive strings

---

## Performance

### Image Loading

```swift
// Kingfisher for async image loading with cache
KFImage(URL(string: merchant.logoUrl))
    .placeholder { ProgressView() }
    .retry(maxCount: 3)
    .cacheOriginalImage()
    .resizable()
    .aspectRatio(contentMode: .fit)
```

### List Optimization

```swift
// Lazy loading with pagination
List {
    ForEach(transactions) { transaction in
        TransactionRow(transaction: transaction)
            .onAppear {
                if transaction == transactions.last {
                    Task { await viewModel.loadMore() }
                }
            }
    }
}
```

### Memory Management

- Use `@StateObject` for owned ViewModels
- Use `@ObservedObject` for injected ViewModels
- Avoid retain cycles in closures

---

## Monitoring

### Analytics (Firebase/Amplitude)

```swift
enum AnalyticsEvent {
    case login(method: String)
    case linkGenerated(platform: String)
    case withdrawalRequested(amount: Decimal)
    
    var name: String { ... }
    var parameters: [String: Any] { ... }
}

final class AnalyticsService {
    static let shared = AnalyticsService()
    
    func track(_ event: AnalyticsEvent) {
        // Firebase.Analytics.logEvent(...)
    }
}
```

### Crash Reporting (Firebase Crashlytics)

```swift
// In AppDelegate
FirebaseApp.configure()
Crashlytics.crashlytics().setCrashlyticsCollectionEnabled(true)
```

### Logging

```swift
enum LogLevel { case debug, info, warning, error }

final class Logger {
    static func log(_ message: String, level: LogLevel = .info, file: String = #file) {
        #if DEBUG
        print("[\(level)] [\(file)] \(message)")
        #endif
    }
}
```

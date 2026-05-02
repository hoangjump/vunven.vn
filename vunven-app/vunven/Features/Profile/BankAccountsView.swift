import SwiftUI

// MARK: - VietQR Bank List

struct VietQRBank: Codable, Identifiable, Sendable {
    let id: Int
    let name: String
    let code: String
    let bin: String?
    let shortName: String
    let logo: String
    let transferSupported: Int?
    let lookupSupported: Int?
}

struct VietQRResponse: Codable, Sendable {
    let code: String
    let data: [VietQRBank]
}

// MARK: - ViewModel

@Observable
final class BankAccountsViewModel {
    var bankAccounts: [BankAccount] = []
    var availableBanks: [VietQRBank] = []
    var isLoading = false
    var showAddSheet = false
    var error: String?

    // Add form
    var selectedBank: VietQRBank?
    var accountNumber = ""
    var accountHolderName = ""
    var isAdding = false

    func load() async {
        isLoading = true
        bankAccounts = (try? await APIClient.shared.request(.bankAccounts) as [BankAccount]) ?? []

        // Fetch bank list from VietQR
        if availableBanks.isEmpty {
            if let url = URL(string: "https://api.vietqr.io/v2/banks") {
                do {
                    let (data, _) = try await URLSession.shared.data(from: url)
                    let response = try JSONDecoder().decode(VietQRResponse.self, from: data)
                    availableBanks = response.data.filter { $0.transferSupported == 1 }
                } catch {
                    // Fallback
                    availableBanks = []
                }
            }
        }
        isLoading = false
    }

    func addAccount() async {
        guard let bank = selectedBank, !accountNumber.isEmpty, !accountHolderName.isEmpty else { return }
        isAdding = true
        error = nil
        do {
            let _: BankAccount = try await APIClient.shared.request(
                .addBankAccount(
                    bankCode: bank.code,
                    bankName: bank.name,
                    bankShortName: bank.shortName,
                    accountNumber: accountNumber,
                    accountHolderName: accountHolderName.uppercased()
                )
            )
            HapticManager.notification(.success)
            resetForm()
            showAddSheet = false
            await load()
        } catch {
            self.error = error.localizedDescription
        }
        isAdding = false
    }

    func setDefault(_ id: Int) async {
        try? await APIClient.shared.requestVoid(.setDefaultBankAccount(id))
        HapticManager.notification(.success)
        await load()
    }

    func delete(_ id: Int) async {
        try? await APIClient.shared.requestVoid(.deleteBankAccount(id))
        HapticManager.notification(.success)
        await load()
    }

    func resetForm() {
        selectedBank = nil
        accountNumber = ""
        accountHolderName = ""
        error = nil
    }
}

// MARK: - View

struct BankAccountsView: View {
    @State private var vm = BankAccountsViewModel()
    @State private var deleteId: Int?

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 12) {
                // Header info
                HStack {
                    Text("Có thể thêm tối đa 5 tài khoản")
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray500)
                    Spacer()
                    Text("\(vm.bankAccounts.count)/5")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(Color.tvGray700)
                }
                .padding(.horizontal, 4)

                // Bank list
                ForEach(vm.bankAccounts) { bank in
                    bankCard(bank: bank)
                }

                // Add button
                if vm.bankAccounts.count < 5 {
                    Button {
                        vm.resetForm()
                        vm.showAddSheet = true
                    } label: {
                        HStack(spacing: 8) {
                            Image(systemName: "plus.circle.fill")
                                .font(.system(size: 18))
                            Text("Thêm tài khoản ngân hàng")
                                .font(.system(size: 14, weight: .medium))
                        }
                        .foregroundStyle(Color.tvPrimary)
                        .frame(maxWidth: .infinity)
                        .frame(height: 50)
                        .background(Color.tvPrimaryLight)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }

                Spacer().frame(height: 100)
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle("Tài khoản ngân hàng")
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .sheet(isPresented: $vm.showAddSheet) {
            addBankSheet
        }
        .alert("Xóa tài khoản?", isPresented: .init(
            get: { deleteId != nil },
            set: { if !$0 { deleteId = nil } }
        )) {
            Button("Hủy", role: .cancel) { deleteId = nil }
            Button("Xóa", role: .destructive) {
                if let id = deleteId {
                    Task { await vm.delete(id) }
                    deleteId = nil
                }
            }
        }
        .overlay {
            if vm.isLoading { ProgressView() }
        }
    }

    // MARK: - Bank Card

    private func bankCard(bank: BankAccount) -> some View {
        VStack(spacing: 0) {
            HStack(spacing: 12) {
                AsyncImage(url: bank.logoURL) { image in
                    image.resizable().scaledToFit()
                } placeholder: {
                    RoundedRectangle(cornerRadius: 8)
                        .fill(Color.tvGray100)
                        .overlay {
                            Text(bank.bankCode.prefix(3))
                                .font(.system(size: 10, weight: .bold))
                                .foregroundStyle(Color.tvGray500)
                        }
                }
                .frame(width: 36, height: 36)
                .clipShape(RoundedRectangle(cornerRadius: 8))

                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 6) {
                        Text(bank.bankShortName ?? bank.bankCode)
                            .font(.system(size: 15, weight: .semibold))
                        if bank.isDefault == true {
                            Text("Mặc định")
                                .font(.system(size: 9, weight: .bold))
                                .foregroundStyle(Color.tvPrimary)
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(Color.tvPrimaryLight)
                                .clipShape(Capsule())
                        }
                    }
                    Text(bank.accountNumber)
                        .font(.system(size: 14, weight: .medium))
                        .foregroundStyle(Color.tvGray700)
                    Text(bank.accountHolderName)
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()
            }
            .padding(16)

            Divider().padding(.horizontal, 16)

            // Actions
            HStack(spacing: 0) {
                if bank.isDefault != true {
                    Button {
                        Task { await vm.setDefault(bank.id) }
                    } label: {
                        HStack(spacing: 4) {
                            Image(systemName: "star")
                                .font(.system(size: 12))
                            Text("Đặt mặc định")
                                .font(.system(size: 12))
                        }
                        .foregroundStyle(Color.tvPrimary)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                    }

                    Divider().frame(height: 20)
                }

                Button {
                    deleteId = bank.id
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "trash")
                            .font(.system(size: 12))
                        Text("Xóa")
                            .font(.system(size: 12))
                    }
                    .foregroundStyle(Color.tvDanger)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                }
            }
        }
        .tvCard()
    }

    // MARK: - Add Bank Sheet

    private var addBankSheet: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 20) {
                    // Bank picker
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Chọn ngân hàng")
                            .font(.system(size: 14, weight: .semibold))

                        if vm.selectedBank != nil {
                            selectedBankRow
                        }

                        // Bank search/list
                        bankPicker
                    }

                    // Account number
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Số tài khoản")
                            .font(.system(size: 14, weight: .semibold))
                        TVTextField(placeholder: "Nhập số tài khoản", text: $vm.accountNumber, icon: "creditcard", keyboardType: .numberPad)
                    }

                    // Account holder
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Chủ tài khoản")
                            .font(.system(size: 14, weight: .semibold))
                        TVTextField(placeholder: "VD: NGUYEN VAN A", text: $vm.accountHolderName, icon: "person")
                    }

                    if let error = vm.error {
                        Text(error)
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvDanger)
                    }

                    PrimaryButton("Thêm tài khoản", isLoading: vm.isAdding) {
                        Task { await vm.addAccount() }
                    }
                    .disabled(vm.selectedBank == nil || vm.accountNumber.isEmpty || vm.accountHolderName.isEmpty)
                    .opacity(vm.selectedBank == nil || vm.accountNumber.isEmpty || vm.accountHolderName.isEmpty ? 0.5 : 1)
                }
                .padding(20)
            }
            .navigationTitle("Thêm ngân hàng")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Hủy") { vm.showAddSheet = false }
                }
            }
        }
        .presentationDetents([.large])
    }

    private var selectedBankRow: some View {
        HStack(spacing: 10) {
            AsyncImage(url: URL(string: vm.selectedBank?.logo ?? "")) { image in
                image.resizable().scaledToFit()
            } placeholder: {
                Color.tvGray100
            }
            .frame(width: 28, height: 28)
            .clipShape(RoundedRectangle(cornerRadius: 6))

            Text(vm.selectedBank?.shortName ?? "")
                .font(.system(size: 14, weight: .semibold))
            Text(vm.selectedBank?.name ?? "")
                .font(.system(size: 12))
                .foregroundStyle(Color.tvGray500)
                .lineLimit(1)

            Spacer()

            Button {
                vm.selectedBank = nil
            } label: {
                Image(systemName: "xmark.circle.fill")
                    .foregroundStyle(Color.tvGray400)
            }
        }
        .padding(10)
        .background(Color.tvPrimaryLight)
        .clipShape(RoundedRectangle(cornerRadius: 10))
    }

    @State private var bankSearch = ""

    private var bankPicker: some View {
        VStack(spacing: 8) {
            if vm.selectedBank == nil {
                HStack {
                    Image(systemName: "magnifyingglass")
                        .foregroundStyle(Color.tvGray400)
                    TextField("Tìm ngân hàng...", text: $bankSearch)
                        .font(.system(size: 14))
                }
                .padding(10)
                .background(Color.tvGray50)
                .clipShape(RoundedRectangle(cornerRadius: 10))

                let filtered = vm.availableBanks.filter {
                    bankSearch.isEmpty ||
                    $0.shortName.localizedCaseInsensitiveContains(bankSearch) ||
                    $0.name.localizedCaseInsensitiveContains(bankSearch) ||
                    $0.code.localizedCaseInsensitiveContains(bankSearch)
                }

                ScrollView {
                    LazyVStack(spacing: 0) {
                        ForEach(filtered.prefix(20)) { bank in
                            Button {
                                vm.selectedBank = bank
                                bankSearch = ""
                            } label: {
                                HStack(spacing: 10) {
                                    AsyncImage(url: URL(string: bank.logo)) { image in
                                        image.resizable().scaledToFit()
                                    } placeholder: {
                                        Color.tvGray100
                                    }
                                    .frame(width: 28, height: 28)
                                    .clipShape(RoundedRectangle(cornerRadius: 6))

                                    VStack(alignment: .leading, spacing: 1) {
                                        Text(bank.shortName)
                                            .font(.system(size: 13, weight: .medium))
                                            .foregroundStyle(Color.tvGray900)
                                        Text(bank.name)
                                            .font(.system(size: 11))
                                            .foregroundStyle(Color.tvGray500)
                                            .lineLimit(1)
                                    }
                                    Spacer()
                                }
                                .padding(.vertical, 8)
                                .padding(.horizontal, 4)
                            }
                            Divider()
                        }
                    }
                }
                .frame(maxHeight: 200)
            }
        }
    }
}

#Preview {
    NavigationStack {
        BankAccountsView()
    }
}

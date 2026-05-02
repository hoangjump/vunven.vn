import SwiftUI
import PhotosUI

// MARK: - ViewModel

@Observable
final class SupportViewModel {
    var tickets: [SupportTicket] = []
    var isLoading = false
    var showCreateSheet = false

    // Create form
    var subject = ""
    var message = ""
    var category = "general"
    var isCreating = false
    var createError: String?

    // Photo attachment
    var selectedPhotos: [PhotosPickerItem] = []
    var attachedImages: [UIImage] = []
    var isUploading = false

    let categories = [
        ("general", "Chung"),
        ("cashback", "Hạt gạo thưởng"),
        ("withdrawal", "Đổi thưởng"),
        ("account", "Tài khoản"),
        ("order", "Đơn hàng"),
        ("technical", "Kỹ thuật"),
        ("other", "Khác"),
    ]

    func load() async {
        isLoading = true
        tickets = (try? await APIClient.shared.request(.myTickets()) as [SupportTicket]) ?? []
        isLoading = false
    }

    func processSelectedPhotos() async {
        for item in selectedPhotos {
            if let data = try? await item.loadTransferable(type: Data.self),
               let image = UIImage(data: data) {
                attachedImages.append(image)
            }
        }
        selectedPhotos = []
    }

    func create() async {
        guard !subject.isEmpty, !message.isEmpty else { return }
        isCreating = true
        createError = nil

        // Upload images first
        var imageUrls: [String] = []
        if !attachedImages.isEmpty {
            isUploading = true
            for (index, image) in attachedImages.enumerated() {
                if let data = image.jpegData(compressionQuality: 0.8) {
                    if let url = try? await APIClient.shared.uploadImage(data, filename: "ticket_\(index).jpg") {
                        imageUrls.append(url)
                    }
                }
            }
            isUploading = false
        }

        do {
            let _: SupportTicket = try await APIClient.shared.request(
                .createTicket(subject: subject, message: message, category: category, attachments: imageUrls)
            )
            HapticManager.notification(.success)
            resetForm()
            showCreateSheet = false
            await load()
        } catch {
            createError = error.localizedDescription
        }
        isCreating = false
    }

    func resetForm() {
        subject = ""
        message = ""
        category = "general"
        createError = nil
        selectedPhotos = []
        attachedImages = []
    }

    func removeImage(at index: Int) {
        attachedImages.remove(at: index)
    }
}

// MARK: - Ticket List

struct SupportView: View {
    @State private var vm = SupportViewModel()

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 12) {
                // Info banner
                HStack(spacing: 12) {
                    Image(systemName: "headphones.circle.fill")
                        .font(.system(size: 32))
                        .foregroundStyle(Color.tvPrimary)

                    VStack(alignment: .leading, spacing: 2) {
                        Text("Trung tâm hỗ trợ")
                            .font(.system(size: 15, weight: .bold))
                        Text("Tạo ticket để được hỗ trợ nhanh nhất")
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                    }

                    Spacer()

                    Button {
                        UIApplication.shared.open(Config.supportURL)
                    } label: {
                        Text("FAQ")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(Color.tvPrimary)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 6)
                            .background(Color.tvPrimaryLight)
                            .clipShape(Capsule())
                    }
                }
                .padding(16)
                .tvCard()

                // Create button
                Button {
                    vm.resetForm()
                    vm.showCreateSheet = true
                } label: {
                    HStack(spacing: 8) {
                        Image(systemName: "plus.circle.fill")
                            .font(.system(size: 16))
                        Text("Tạo ticket hỗ trợ mới")
                            .font(.system(size: 14, weight: .semibold))
                    }
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .frame(height: 46)
                    .background(Color.tvPrimary)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }

                // Ticket list
                if vm.tickets.isEmpty && !vm.isLoading {
                    VStack(spacing: 12) {
                        Image(systemName: "ticket")
                            .font(.system(size: 40))
                            .foregroundStyle(Color.tvGray200)
                        Text("Chưa có ticket nào")
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvGray400)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 40)
                } else {
                    ForEach(vm.tickets) { ticket in
                        NavigationLink {
                            TicketDetailView(ticketId: ticket.id)
                        } label: {
                            ticketRow(ticket: ticket)
                        }
                    }
                }

                Spacer().frame(height: 100)
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle("Hỗ trợ")
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .sheet(isPresented: $vm.showCreateSheet) {
            createTicketSheet
        }
        .overlay {
            if vm.isLoading { ProgressView() }
        }
    }

    // MARK: - Ticket Row

    private func ticketRow(ticket: SupportTicket) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(ticket.ticketNumber)
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvGray400)
                Spacer()
                ticketStatusBadge(ticket.status, display: ticket.statusDisplay)
            }

            Text(ticket.subject)
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Color.tvGray900)
                .lineLimit(1)

            HStack(spacing: 12) {
                Label(ticket.categoryDisplay, systemImage: "tag")
                    .font(.system(size: 11))
                    .foregroundStyle(Color.tvGray500)

                if let date = ticket.createdAt {
                    Label(formatDate(date), systemImage: "clock")
                        .font(.system(size: 11))
                        .foregroundStyle(Color.tvGray400)
                }

            }
        }
        .padding(14)
        .tvCard()
    }

    private func ticketStatusBadge(_ status: String, display: String) -> some View {
        let color: Color = switch status {
        case "open": .tvInfo
        case "in_progress": .tvWarning
        case "waiting_user": .tvPrimary
        case "resolved": .tvSuccess
        default: .tvGray400
        }

        return Text(display)
            .font(.system(size: 10, weight: .semibold))
            .foregroundStyle(color)
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .background(color.opacity(0.1))
            .clipShape(Capsule())
    }

    private func formatDate(_ isoDate: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = formatter.date(from: isoDate) else { return "" }
        let display = DateFormatter()
        display.dateFormat = "dd/MM"
        return display.string(from: date)
    }

    // MARK: - Create Sheet

    private var createTicketSheet: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 20) {
                    // Category picker
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Loại yêu cầu")
                            .font(.system(size: 14, weight: .semibold))

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(vm.categories, id: \.0) { cat in
                                    Button {
                                        vm.category = cat.0
                                    } label: {
                                        Text(cat.1)
                                            .font(.system(size: 13, weight: vm.category == cat.0 ? .semibold : .regular))
                                            .foregroundStyle(vm.category == cat.0 ? .white : Color.tvGray700)
                                            .padding(.horizontal, 14)
                                            .padding(.vertical, 8)
                                            .background(vm.category == cat.0 ? Color.tvPrimary : Color.tvGray100)
                                            .clipShape(Capsule())
                                    }
                                }
                            }
                        }
                    }

                    // Subject
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Tiêu đề")
                            .font(.system(size: 14, weight: .semibold))
                        TVTextField(placeholder: "Mô tả ngắn gọn vấn đề", text: $vm.subject, icon: "pencil")
                    }

                    // Message
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Nội dung chi tiết")
                            .font(.system(size: 14, weight: .semibold))
                        TextEditor(text: $vm.message)
                            .font(.system(size: 14))
                            .frame(minHeight: 120)
                            .padding(8)
                            .background(Color.tvGray50)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                            .overlay(
                                RoundedRectangle(cornerRadius: 12)
                                    .stroke(Color.tvGray200, lineWidth: 0.5)
                            )
                    }

                    // Photo attachments
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Ảnh đính kèm")
                            .font(.system(size: 14, weight: .semibold))

                        // Attached images preview
                        if !vm.attachedImages.isEmpty {
                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 8) {
                                    ForEach(Array(vm.attachedImages.enumerated()), id: \.offset) { index, image in
                                        ZStack(alignment: .topTrailing) {
                                            Image(uiImage: image)
                                                .resizable()
                                                .scaledToFill()
                                                .frame(width: 80, height: 80)
                                                .clipShape(RoundedRectangle(cornerRadius: 8))

                                            Button {
                                                vm.removeImage(at: index)
                                            } label: {
                                                Image(systemName: "xmark.circle.fill")
                                                    .font(.system(size: 18))
                                                    .foregroundStyle(.white)
                                                    .background(Circle().fill(.black.opacity(0.5)))
                                            }
                                            .offset(x: 4, y: -4)
                                        }
                                    }
                                }
                            }
                        }

                        PhotosPicker(selection: $vm.selectedPhotos, maxSelectionCount: 5, matching: .images) {
                            HStack(spacing: 6) {
                                Image(systemName: "photo.badge.plus")
                                    .font(.system(size: 14))
                                Text(vm.attachedImages.isEmpty ? "Thêm ảnh chụp màn hình" : "Thêm ảnh (\(vm.attachedImages.count)/5)")
                                    .font(.system(size: 13, weight: .medium))
                            }
                            .foregroundStyle(Color.tvPrimary)
                            .frame(maxWidth: .infinity)
                            .frame(height: 44)
                            .background(Color.tvPrimaryLight)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                        .onChange(of: vm.selectedPhotos) {
                            Task { await vm.processSelectedPhotos() }
                        }
                    }

                    if let error = vm.createError {
                        Text(error)
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvDanger)
                    }

                    PrimaryButton(
                        vm.isUploading ? "Đang tải ảnh..." : "Gửi yêu cầu hỗ trợ",
                        isLoading: vm.isCreating
                    ) {
                        Task { await vm.create() }
                    }
                    .disabled(vm.subject.isEmpty || vm.message.count < 5)
                    .opacity(vm.subject.isEmpty || vm.message.count < 5 ? 0.5 : 1)
                }
                .padding(20)
            }
            .navigationTitle("Tạo ticket")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Hủy") { vm.showCreateSheet = false }
                }
            }
        }
        .presentationDetents([.large])
    }
}

#Preview {
    NavigationStack {
        SupportView()
    }
}

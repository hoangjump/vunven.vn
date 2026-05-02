import SwiftUI
import PhotosUI

@Observable
final class TicketDetailViewModel {
    var ticket: SupportTicket?
    var isLoading = false
    var replyText = ""
    var isSending = false
    var showCloseAlert = false
    var error: String?

    // Photo
    var selectedPhoto: [PhotosPickerItem] = []
    var attachedImage: UIImage?

    let ticketId: Int

    init(ticketId: Int) {
        self.ticketId = ticketId
    }

    func load() async {
        isLoading = true
        ticket = try? await APIClient.shared.request(.ticketDetail(ticketId))
        isLoading = false
    }

    func processPhoto() async {
        guard let item = selectedPhoto.first,
              let data = try? await item.loadTransferable(type: Data.self),
              let image = UIImage(data: data) else { return }
        attachedImage = image
        selectedPhoto = []
    }

    func sendReply() async {
        guard !replyText.isEmpty || attachedImage != nil else { return }
        isSending = true
        error = nil

        // Upload image if attached
        var imageUrls: [String] = []
        if let image = attachedImage, let data = image.jpegData(compressionQuality: 0.8) {
            if let url = try? await APIClient.shared.uploadImage(data, filename: "reply_\(ticketId).jpg") {
                imageUrls.append(url)
            }
        }

        do {
            let _: TicketReply = try await APIClient.shared.request(
                .replyTicket(ticketId, message: replyText.isEmpty ? "📎" : replyText, attachments: imageUrls)
            )
            replyText = ""
            attachedImage = nil
            HapticManager.notification(.success)
            await load()
        } catch {
            self.error = error.localizedDescription
        }
        isSending = false
    }

    func closeTicket() async {
        do {
            try await APIClient.shared.requestVoid(.closeTicket(ticketId))
            HapticManager.notification(.success)
            await load()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct TicketDetailView: View {
    let ticketId: Int
    @State private var vm: TicketDetailViewModel

    init(ticketId: Int) {
        self.ticketId = ticketId
        _vm = State(initialValue: TicketDetailViewModel(ticketId: ticketId))
    }

    var body: some View {
        VStack(spacing: 0) {
            // Messages
            ScrollView(showsIndicators: false) {
                VStack(spacing: 12) {
                    if let ticket = vm.ticket {
                        ticketHeader(ticket)
                    }

                    if let replies = vm.ticket?.replies {
                        ForEach(replies.filter { $0.isInternalNote != true }) { reply in
                            messageBubble(reply: reply)
                        }
                    }

                    if let error = vm.error {
                        Text(error)
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvDanger)
                    }
                }
                .padding(16)
            }

            // Reply input — chỉ ẩn khi ticket đã đóng
            if vm.ticket?.status == "closed" {
                closedBanner
                    .padding(.bottom, 70)
            } else {
                replyBar
                    .padding(.bottom, 70)
            }
        }
        .background(Color.tvBackground)
        .navigationTitle(vm.ticket?.ticketNumber ?? "Ticket")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if vm.ticket?.status != "closed" {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        vm.showCloseAlert = true
                    } label: {
                        Text("Đóng")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvDanger)
                    }
                }
            }
        }
        .alert("Đóng ticket?", isPresented: $vm.showCloseAlert) {
            Button("Hủy", role: .cancel) {}
            Button("Đóng ticket", role: .destructive) {
                Task { await vm.closeTicket() }
            }
        } message: {
            Text("Ticket sẽ được đóng và không thể trả lời thêm.")
        }
        .task { await vm.load() }
        .overlay {
            if vm.isLoading { ProgressView() }
        }
    }

    // MARK: - Ticket Header

    private func ticketHeader(_ ticket: SupportTicket) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(ticket.categoryDisplay)
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvPrimary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(Color.tvPrimaryLight)
                    .clipShape(Capsule())

                statusBadge(ticket.status, display: ticket.statusDisplay)
                Spacer()
            }

            Text(ticket.subject)
                .font(.system(size: 16, weight: .bold))
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .tvCard()
    }

    private func statusBadge(_ status: String, display: String) -> some View {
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

    // MARK: - Message Bubble

    private func messageBubble(reply: TicketReply) -> some View {
        let isStaff = reply.isStaff == true

        return HStack {
            if !isStaff { Spacer(minLength: 50) }

            VStack(alignment: isStaff ? .leading : .trailing, spacing: 4) {
                HStack(spacing: 4) {
                    if isStaff {
                        Image(systemName: "headphones")
                            .font(.system(size: 10))
                            .foregroundStyle(Color.tvPrimary)
                        Text("Hỗ trợ viên")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(Color.tvPrimary)
                    } else {
                        Text("Bạn")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(Color.tvGray500)
                    }
                }

                VStack(alignment: .leading, spacing: 6) {
                    if !reply.message.isEmpty && reply.message != "📎" {
                        Text(reply.message)
                            .font(.system(size: 14))
                            .foregroundStyle(isStaff ? Color.tvGray900 : .white)
                    }

                    if let attachments = reply.attachments {
                        ForEach(attachments, id: \.self) { imageUrl in
                            AsyncImage(url: URL(string: imageUrl)) { image in
                                image
                                    .resizable()
                                    .scaledToFit()
                                    .frame(maxWidth: 200, maxHeight: 200)
                                    .clipShape(RoundedRectangle(cornerRadius: 8))
                            } placeholder: {
                                RoundedRectangle(cornerRadius: 8)
                                    .fill(isStaff ? Color.tvGray200 : Color.white.opacity(0.3))
                                    .frame(width: 100, height: 60)
                                    .overlay {
                                        ProgressView().scaleEffect(0.7)
                                    }
                            }
                        }
                    }
                }
                .padding(12)
                .background(isStaff ? Color.tvGray50 : Color.tvPrimary)
                .clipShape(RoundedRectangle(cornerRadius: 14))

                if let date = reply.createdAt {
                    Text(formatTime(date))
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvGray400)
                }
            }

            if isStaff { Spacer(minLength: 50) }
        }
    }

    private func formatTime(_ isoDate: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = formatter.date(from: isoDate) else { return "" }
        let display = DateFormatter()
        display.dateFormat = "dd/MM HH:mm"
        return display.string(from: date)
    }

    // MARK: - Reply Bar

    private var replyBar: some View {
        VStack(spacing: 0) {
            // Attached image preview
            if let image = vm.attachedImage {
                HStack {
                    ZStack(alignment: .topTrailing) {
                        Image(uiImage: image)
                            .resizable()
                            .scaledToFill()
                            .frame(width: 60, height: 60)
                            .clipShape(RoundedRectangle(cornerRadius: 8))

                        Button {
                            vm.attachedImage = nil
                        } label: {
                            Image(systemName: "xmark.circle.fill")
                                .font(.system(size: 16))
                                .foregroundStyle(.white)
                                .background(Circle().fill(.black.opacity(0.5)))
                        }
                        .offset(x: 4, y: -4)
                    }
                    Spacer()
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
            }

            HStack(spacing: 8) {
                // Photo button
                PhotosPicker(selection: $vm.selectedPhoto, maxSelectionCount: 1, matching: .images) {
                    Image(systemName: "photo")
                        .font(.system(size: 18))
                        .foregroundStyle(Color.tvGray500)
                }
                .onChange(of: vm.selectedPhoto) {
                    Task { await vm.processPhoto() }
                }

                TextField("Nhập tin nhắn...", text: $vm.replyText)
                    .font(.system(size: 14))
                    .padding(10)
                    .background(Color.tvGray50)
                    .clipShape(RoundedRectangle(cornerRadius: 20))

                Button {
                    Task { await vm.sendReply() }
                } label: {
                    if vm.isSending {
                        ProgressView()
                            .tint(.white)
                            .scaleEffect(0.7)
                    } else {
                        Image(systemName: "paperplane.fill")
                            .font(.system(size: 16))
                    }
                }
                .frame(width: 38, height: 38)
                .background(canSend ? Color.tvPrimary : Color.tvGray200)
                .foregroundStyle(canSend ? .white : Color.tvGray400)
                .clipShape(Circle())
                .disabled(!canSend || vm.isSending)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
        }
        .background(Color.tvCard)
    }

    private var canSend: Bool {
        !vm.replyText.isEmpty || vm.attachedImage != nil
    }

    // MARK: - Closed Banner

    private var closedBanner: some View {
        HStack(spacing: 8) {
            Image(systemName: "checkmark.circle.fill")
                .foregroundStyle(Color.tvSuccess)
            Text("Ticket đã được đóng")
                .font(.system(size: 13))
                .foregroundStyle(Color.tvGray500)
        }
        .frame(maxWidth: .infinity)
        .padding(14)
        .background(Color.tvSuccessLight)
    }
}

#Preview {
    NavigationStack {
        TicketDetailView(ticketId: 1)
    }
}

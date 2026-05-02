import Foundation

struct PostUser: Codable, Sendable {
    let userId: Int
    let fullName: String
    let avatar: String?
    let role: String?
}

struct PollOption: Codable, Sendable {
    let id: Int?
    let text: String
    let votes: Int?
}

struct Poll: Codable, Sendable {
    let question: String?
    let options: [PollOption]?
    let totalVotes: Int?
    let userVotedOption: Int?
    let expiresAt: String?
}

struct PostTag: Codable, Sendable {
    let slug: String
    let name: String
    let color: String
}

struct SocialPostMedia: Codable, Identifiable, Sendable {
    let id: Int
    let postId: Int?
    let type: String?
    let url: String
    let provider: String?
    let sortOrder: Int?
    let createdAt: String?
}

struct SocialPost: Codable, Identifiable, Sendable {
    let id: Int
    let userId: Int?
    let content: String?
    let imageUrl: String?
    let videoUrl: String?
    let postType: String? // text, image, video, poll
    let sharePageUrl: String?
    let sharePayloadUrl: String?
    let shareGeneratedAt: String?
    let isPinned: Bool?
    let isPublished: Bool?
    let createdAt: String?
    let updatedAt: String?
    let user: PostUser?
    let likesCount: Int?
    let commentsCount: Int?
    let isLiked: Bool?
    let poll: Poll?
    let tags: [String]?
    let media: [SocialPostMedia]?

    init(
        id: Int,
        userId: Int?,
        content: String?,
        imageUrl: String?,
        videoUrl: String?,
        postType: String?,
        sharePageUrl: String?,
        sharePayloadUrl: String?,
        shareGeneratedAt: String?,
        isPinned: Bool?,
        isPublished: Bool?,
        createdAt: String?,
        updatedAt: String?,
        user: PostUser?,
        likesCount: Int?,
        commentsCount: Int?,
        isLiked: Bool?,
        poll: Poll?,
        tags: [String]?,
        media: [SocialPostMedia]? = nil
    ) {
        self.id = id
        self.userId = userId
        self.content = content
        self.imageUrl = imageUrl
        self.videoUrl = videoUrl
        self.postType = postType
        self.sharePageUrl = sharePageUrl
        self.sharePayloadUrl = sharePayloadUrl
        self.shareGeneratedAt = shareGeneratedAt
        self.isPinned = isPinned
        self.isPublished = isPublished
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.user = user
        self.likesCount = likesCount
        self.commentsCount = commentsCount
        self.isLiked = isLiked
        self.poll = poll
        self.tags = tags
        self.media = media
    }
}

struct PostComment: Codable, Identifiable, Sendable {
    let id: Int
    let postId: Int?
    let userId: Int?
    let content: String
    let parentId: Int?
    let createdAt: String?
    let user: PostUser?
}

struct LikeResult: Codable, Sendable {
    let liked: Bool
    let likesCount: Int
}

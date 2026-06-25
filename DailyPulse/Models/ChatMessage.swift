import Foundation

enum ChatRole: String, Codable {
    case user
    case assistant
}

struct ChatMessage: Identifiable, Codable, Hashable {
    var id: UUID
    var role: ChatRole
    var content: String
    var createdAt: Date

    static let welcome = ChatMessage(
        id: UUID(),
        role: .assistant,
        content: "我在这里。你可以告诉我今天的状态，我们一起把计划调得轻一点、舒服一点。",
        createdAt: Date()
    )
}

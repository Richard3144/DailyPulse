import Foundation

@MainActor
final class AIChatViewModel: ObservableObject {
    @Published var messages: [ChatMessage] = [.welcome]
    @Published var inputText = ""
    @Published var isThinking = false

    private let service: AIService

    init(service: AIService = MockAIService()) {
        self.service = service
    }

    func load(messages: [ChatMessage]) {
        guard self.messages != messages else { return }
        self.messages = messages.isEmpty ? [.welcome] : messages
    }

    func send(text: String, mode: LifeMode) async {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !isThinking else { return }

        inputText = ""
        messages.append(ChatMessage(id: UUID(), role: .user, content: trimmed, createdAt: Date()))
        isThinking = true
        let reply = await service.reply(to: trimmed, mode: mode)
        isThinking = false
        messages.append(ChatMessage(id: UUID(), role: .assistant, content: reply, createdAt: Date()))
    }
}

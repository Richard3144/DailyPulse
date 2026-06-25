import SwiftUI

struct AIChatView: View {
    @EnvironmentObject private var store: AppStore
    @StateObject var viewModel: AIChatViewModel

    private let quickQuestions = [
        "今天不想运动怎么办？",
        "我想减肥，怎么安排？",
        "最近睡不好怎么办？",
        "今天感冒了，还能健身吗？",
        "我压力有点大"
    ]

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                ScrollViewReader { proxy in
                    ScrollView {
                        LazyVStack(spacing: 12) {
                            ForEach(viewModel.messages) { message in
                                ChatBubble(message: message)
                                    .id(message.id)
                            }

                            if viewModel.isThinking {
                                HStack {
                                    ProgressView()
                                    Text("Pulse 正在想一想")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                    Spacer()
                                }
                                .padding(.horizontal)
                            }
                        }
                        .padding()
                    }
                    .onChange(of: viewModel.messages.count) { _ in
                        guard let last = viewModel.messages.last else { return }
                        withAnimation {
                            proxy.scrollTo(last.id, anchor: .bottom)
                        }
                    }
                }

                quickQuestionBar
                inputBar
            }
            .background(Color.dailyBackground.ignoresSafeArea())
            .navigationTitle("Pulse")
            .onAppear {
                viewModel.load(messages: store.state.chatMessages)
            }
        }
    }

    private var quickQuestionBar: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(quickQuestions, id: \.self) { question in
                    Button(question) {
                        send(question)
                    }
                    .font(.caption.weight(.semibold))
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(.dailyGreen.opacity(0.12), in: Capsule())
                }
            }
            .padding(.horizontal)
            .padding(.vertical, 8)
        }
        .background(.regularMaterial)
    }

    private var inputBar: some View {
        HStack(spacing: 10) {
            TextField("告诉 Pulse 你今天的状态", text: $viewModel.inputText, axis: .vertical)
                .lineLimit(1...4)
                .textFieldStyle(.roundedBorder)

            Button {
                send(viewModel.inputText)
            } label: {
                Image(systemName: "paperplane.fill")
                    .font(.headline)
            }
            .disabled(viewModel.inputText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
        }
        .padding()
        .background(.regularMaterial)
    }

    private func send(_ text: String) {
        Task {
            await viewModel.send(text: text, mode: store.user.mode)
            store.updateChatMessages(viewModel.messages)
        }
    }
}

private struct ChatBubble: View {
    let message: ChatMessage

    var body: some View {
        HStack {
            if message.role == .user {
                Spacer(minLength: 40)
            }

            Text(message.content)
                .font(.body)
                .padding(.horizontal, 14)
                .padding(.vertical, 10)
                .background(background, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .foregroundStyle(message.role == .user ? .white : .primary)

            if message.role == .assistant {
                Spacer(minLength: 40)
            }
        }
    }

    private var background: Color {
        message.role == .user ? .dailyGreen : Color(.secondarySystemBackground)
    }
}

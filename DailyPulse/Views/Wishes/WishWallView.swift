import SwiftUI

struct WishWallView: View {
    @EnvironmentObject private var store: AppStore

    private let columns = [GridItem(.flexible()), GridItem(.flexible())]

    var body: some View {
        ScrollView {
            if store.redeemedWishes.isEmpty {
                Text("愿望墙还在等待第一个被点亮的奖励。")
                    .foregroundStyle(.secondary)
                    .padding()
                    .softCard()
                    .padding()
            } else {
                LazyVGrid(columns: columns, spacing: 12) {
                    ForEach(store.redeemedWishes) { wish in
                        VStack(alignment: .leading, spacing: 10) {
                            Image(systemName: "sparkles")
                                .font(.title2)
                                .foregroundStyle(.dailyOrange)
                            Text(wish.title)
                                .font(.headline)
                            if let redeemedAt = wish.redeemedAt {
                                Text(DateFormatter.readableDate.string(from: redeemedAt))
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                            Text(wish.note.isEmpty ? "这一刻值得被记住。" : wish.note)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .softCard()
                    }
                }
                .padding()
            }
        }
        .background(Color.dailyBackground.ignoresSafeArea())
        .navigationTitle("愿望墙")
    }
}

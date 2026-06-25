import SwiftUI

struct WishLibraryView: View {
    @EnvironmentObject private var store: AppStore
    @State private var isAddingWish = false
    @State private var toast: String?

    private let viewModel = WishViewModel()

    var body: some View {
        ZStack(alignment: .bottom) {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    HStack {
                        StatCard(title: "可用积分", value: "\(store.user.totalPoints)", icon: "star.fill", tint: .dailyGreen)
                    }

                    ForEach(store.wishes.filter { !$0.isRedeemed }) { wish in
                        WishRow(wish: wish) {
                            let result = store.redeem(wish)
                            show(viewModel.redeemMessage(for: result))
                        }
                    }

                    if store.wishes.filter({ !$0.isRedeemed }).isEmpty {
                        Text("愿望库暂时空了，可以新增一个想兑换的奖励。")
                            .foregroundStyle(.secondary)
                            .softCard()
                    }
                }
                .padding()
            }
            .background(Color.dailyBackground.ignoresSafeArea())

            if let toast {
                Text(toast)
                    .font(.subheadline.weight(.semibold))
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                    .background(.thinMaterial, in: Capsule())
                    .shadow(radius: 8)
                    .padding(.bottom, 12)
            }
        }
        .navigationTitle("愿望库")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    isAddingWish = true
                } label: {
                    Image(systemName: "plus")
                }
            }
        }
        .sheet(isPresented: $isAddingWish) {
            AddWishView()
        }
    }

    private func show(_ text: String) {
        withAnimation {
            toast = text
        }
        Task {
            try? await Task.sleep(nanoseconds: 1_700_000_000)
            await MainActor.run {
                withAnimation {
                    toast = nil
                }
            }
        }
    }
}

private struct WishRow: View {
    let wish: Wish
    var onRedeem: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 5) {
                    Text(wish.title)
                        .font(.headline)
                    Text(wish.description)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Text("\(wish.requiredPoints)")
                    .font(.headline.monospacedDigit())
                    .foregroundStyle(.dailyGreen)
            }

            PrimaryButton(title: "兑换", systemImage: "gift.fill", action: onRedeem)
        }
        .softCard()
    }
}

private struct AddWishView: View {
    @EnvironmentObject private var store: AppStore
    @Environment(\.dismiss) private var dismiss

    @State private var title = ""
    @State private var amountText = ""
    @State private var description = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("愿望") {
                    TextField("愿望名称", text: $title)
                    TextField("预计金额", text: $amountText)
                        .keyboardType(.decimalPad)
                    TextField("愿望描述", text: $description, axis: .vertical)
                        .lineLimit(2...4)
                }

                Section {
                    Text("自定义愿望积分 = 预计金额 × 2。")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("新增愿望")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("取消") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("保存") {
                        store.addWish(title: title, estimatedAmount: Double(amountText) ?? 0, description: description)
                        dismiss()
                    }
                    .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }
}

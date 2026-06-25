import SwiftUI

struct ProfileView: View {
    @EnvironmentObject private var store: AppStore
    @State private var showResetConfirmation = false

    private let viewModel = ProfileViewModel()

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    profileHeader
                    statsGrid
                    modePicker
                    featureLinks
                }
                .padding()
            }
            .background(Color.dailyBackground.ignoresSafeArea())
            .navigationTitle("我的")
            .confirmationDialog("重置演示数据？", isPresented: $showResetConfirmation, titleVisibility: .visible) {
                Button("重置", role: .destructive) {
                    store.resetDemoData()
                }
                Button("取消", role: .cancel) {}
            }
        }
    }

    private var profileHeader: some View {
        HStack(spacing: 16) {
            Image(systemName: store.user.avatar)
                .font(.system(size: 38))
                .frame(width: 72, height: 72)
                .foregroundStyle(.dailyGreen)
                .background(Color.dailyGreen.opacity(0.14), in: Circle())

            VStack(alignment: .leading, spacing: 6) {
                Text(store.user.name)
                    .font(.title2.weight(.bold))
                Text(store.user.mode.rawValue)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Text(store.user.mode.encouragement)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer()
        }
        .softCard()
    }

    private var statsGrid: some View {
        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
            StatCard(title: "当前积分", value: "\(store.user.totalPoints)", icon: "star.fill", tint: .dailyGreen)
            StatCard(title: "连续天数", value: "\(store.user.currentStreak)", icon: "flame.fill", tint: .dailyOrange)
            StatCard(title: "本月完成率", value: viewModel.percentText(store.monthCompletionRate()), icon: "chart.pie.fill", tint: .dailyGreen)
            StatCard(title: "已兑换愿望", value: "\(store.redeemedWishes.count)", icon: "gift.fill", tint: .dailyOrange)
        }
    }

    private var modePicker: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("生活模式")
                .font(.headline)
            Picker("生活模式", selection: Binding(
                get: { store.user.mode },
                set: { store.setMode($0) }
            )) {
                ForEach(LifeMode.allCases) { mode in
                    Text(mode.rawValue).tag(mode)
                }
            }
            .pickerStyle(.menu)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .softCard()
    }

    private var featureLinks: some View {
        VStack(spacing: 10) {
            NavigationLink {
                WishLibraryView()
            } label: {
                row(icon: "gift", title: "愿望库", subtitle: "用积分兑换自己的奖励")
            }

            NavigationLink {
                WishWallView()
            } label: {
                row(icon: "sparkles.rectangle.stack", title: "愿望墙", subtitle: "看看已经点亮的时刻")
            }

            NavigationLink {
                StatisticsView()
            } label: {
                row(icon: "chart.xyaxis.line", title: "数据统计", subtitle: "查看完成率和积分变化")
            }

            row(icon: "paintpalette", title: "主题设置", subtitle: "P1：深色模式与主题色入口已预留")
            row(icon: "info.circle", title: "关于 DailyPulse", subtitle: "会陪伴、会奖励、会懂你的每日打卡")

            Button(role: .destructive) {
                showResetConfirmation = true
            } label: {
                row(icon: "arrow.counterclockwise", title: "重置演示数据", subtitle: "清空本地保存的打卡和积分")
            }
        }
        .buttonStyle(.plain)
    }

    private func row(icon: String, title: String, subtitle: String) -> some View {
        HStack(spacing: 12) {
            Image(systemName: icon)
                .font(.headline)
                .frame(width: 40, height: 40)
                .foregroundStyle(.dailyGreen)
                .background(Color.dailyGreen.opacity(0.12), in: Circle())
            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.headline)
                    .foregroundStyle(.primary)
                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            Image(systemName: "chevron.right")
                .font(.caption.weight(.semibold))
                .foregroundStyle(.tertiary)
        }
        .padding(14)
        .background(Color.dailyCard, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
}

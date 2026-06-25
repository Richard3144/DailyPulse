import SwiftUI

struct TodayView: View {
    @EnvironmentObject private var store: AppStore
    @State private var selectedHabit: Habit?
    @State private var isAddingHabit = false
    @State private var toast: String?

    private let viewModel = TodayViewModel()

    var body: some View {
        NavigationStack {
            ZStack(alignment: .bottom) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        hero
                        habitList
                    }
                    .padding()
                }
                .background(Color.dailyBackground.ignoresSafeArea())
                .navigationTitle("今日")
                .toolbar {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            isAddingHabit = true
                        } label: {
                            Image(systemName: "plus")
                        }
                        .accessibilityLabel("新增习惯")
                    }
                }

                if let toast {
                    Text(toast)
                        .font(.subheadline.weight(.semibold))
                        .padding(.horizontal, 16)
                        .padding(.vertical, 12)
                        .background(.thinMaterial, in: Capsule())
                        .shadow(radius: 8)
                        .padding(.bottom, 12)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .sheet(isPresented: $isAddingHabit) {
                AddHabitView()
            }
            .sheet(item: $selectedHabit) { habit in
                HabitDetailView(habit: habit)
            }
        }
    }

    private var hero: some View {
        let rate = store.completionRate()

        return VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(viewModel.greeting())
                        .font(.title2.weight(.bold))
                    Text(DateFormatter.readableDate.string(from: Date()))
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                    Text(viewModel.encouragement(rate: rate))
                        .font(.body)
                        .foregroundStyle(.secondary)
                        .padding(.top, 4)
                }
                Spacer()
                ProgressRing(progress: rate, lineWidth: 9)
                    .frame(width: 88, height: 88)
            }

            HStack(spacing: 12) {
                StatCard(title: "今日积分", value: "+\(store.pointsEarned())", icon: "sparkles", tint: .dailyOrange)
                StatCard(title: "总积分", value: "\(store.user.totalPoints)", icon: "star.fill", tint: .dailyGreen)
            }
        }
        .softCard()
    }

    private var habitList: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("今日任务")
                    .font(.title3.weight(.bold))
                Spacer()
                Text("\(store.activeHabits.filter { store.isCompleted($0) }.count)/\(store.activeHabits.count)")
                    .font(.subheadline.monospacedDigit())
                    .foregroundStyle(.secondary)
            }

            ForEach(store.activeHabits) { habit in
                HabitCard(
                    habit: habit,
                    isCompleted: store.isCompleted(habit),
                    onToggle: { showToast(store.toggleHabit(habit)) }
                )
                .onTapGesture {
                    selectedHabit = habit
                }
            }
        }
    }

    private func showToast(_ message: String) {
        withAnimation {
            toast = message
        }

        Task {
            try? await Task.sleep(nanoseconds: 1_800_000_000)
            await MainActor.run {
                withAnimation {
                    toast = nil
                }
            }
        }
    }
}

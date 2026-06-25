import SwiftUI

struct HabitDetailView: View {
    @EnvironmentObject private var store: AppStore
    @Environment(\.dismiss) private var dismiss

    let habit: Habit
    var date: Date = Date()

    @State private var note = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    header

                    VStack(alignment: .leading, spacing: 10) {
                        Text("文字备注")
                            .font(.headline)
                        TextEditor(text: $note)
                            .frame(minHeight: 120)
                            .padding(10)
                            .background(Color(.tertiarySystemBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    .softCard()

                    placeholder(title: "图片上传", icon: "photo", text: "MVP 暂以本地占位展示，后续可接入照片选择器。")
                    placeholder(title: "语音备注", icon: "mic", text: "语音识别为 P2，当前保留入口。")

                    PrimaryButton(title: "保存备注", systemImage: "square.and.arrow.down") {
                        store.updateNote(for: habit, note: note, on: date)
                        dismiss()
                    }
                }
                .padding()
            }
            .background(Color.dailyBackground.ignoresSafeArea())
            .navigationTitle("打卡详情")
            .onAppear {
                note = store.record(for: habit, on: date)?.note ?? ""
            }
        }
    }

    private var header: some View {
        HStack(spacing: 14) {
            Image(systemName: habit.icon)
                .font(.title2)
                .frame(width: 52, height: 52)
                .foregroundStyle(.dailyGreen)
                .background(Color.dailyGreen.opacity(0.12), in: Circle())

            VStack(alignment: .leading, spacing: 6) {
                Text(habit.title)
                    .font(.title3.weight(.bold))
                Text(store.isCompleted(habit, on: date) ? "今日状态：已完成" : "今日状态：未完成")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Text(habit.targetDescription)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer()
        }
        .softCard()
    }

    private func placeholder(title: String, icon: String, text: String) -> some View {
        HStack(spacing: 12) {
            Image(systemName: icon)
                .font(.title3)
                .frame(width: 42, height: 42)
                .foregroundStyle(.dailyOrange)
                .background(Color.dailyOrange.opacity(0.12), in: Circle())
            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .font(.headline)
                Text(text)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer()
        }
        .softCard()
    }
}

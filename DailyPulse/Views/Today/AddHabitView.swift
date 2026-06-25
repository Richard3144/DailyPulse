import SwiftUI

struct AddHabitView: View {
    @EnvironmentObject private var store: AppStore
    @Environment(\.dismiss) private var dismiss

    @State private var title = ""
    @State private var icon = "star.fill"
    @State private var difficulty: HabitDifficulty = .easy
    @State private var targetDescription = ""
    @State private var repeatsDaily = true

    var body: some View {
        NavigationStack {
            Form {
                Section("习惯") {
                    TextField("例如：背单词 15 分钟", text: $title)
                    TextField("SF Symbols 图标，例如 book.fill", text: $icon)
                    Picker("难度", selection: $difficulty) {
                        ForEach(HabitDifficulty.allCases) { difficulty in
                            Text("\(difficulty.rawValue) · \(difficulty.defaultPoints) 积分").tag(difficulty)
                        }
                    }
                    Toggle("每天重复", isOn: $repeatsDaily)
                }

                Section("目标说明") {
                    TextField("写一句温柔的目标说明", text: $targetDescription, axis: .vertical)
                        .lineLimit(2...4)
                }
            }
            .navigationTitle("新增习惯")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("取消") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("保存") {
                        store.addHabit(title: title, icon: icon, difficulty: difficulty, targetDescription: targetDescription, repeatsDaily: repeatsDaily)
                        dismiss()
                    }
                    .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }
}

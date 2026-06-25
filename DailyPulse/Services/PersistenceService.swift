import Foundation

struct PersistenceService {
    private let fileName = "daily-pulse-state.json"

    private var fileURL: URL {
        let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first!
        return directory.appendingPathComponent(fileName)
    }

    func load() -> AppState {
        do {
            let data = try Data(contentsOf: fileURL)
            let decoder = JSONDecoder()
            decoder.dateDecodingStrategy = .iso8601
            return try decoder.decode(AppState.self, from: data)
        } catch {
            return .initial
        }
    }

    func save(_ state: AppState) {
        do {
            let encoder = JSONEncoder()
            encoder.dateEncodingStrategy = .iso8601
            encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
            let data = try encoder.encode(state)
            try data.write(to: fileURL, options: [.atomic])
        } catch {
            assertionFailure("Failed to save DailyPulse state: \(error)")
        }
    }

    func reset() {
        try? FileManager.default.removeItem(at: fileURL)
    }
}

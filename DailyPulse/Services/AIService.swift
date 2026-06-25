import Foundation

protocol AIService {
    func reply(to text: String, mode: LifeMode) async -> String
}

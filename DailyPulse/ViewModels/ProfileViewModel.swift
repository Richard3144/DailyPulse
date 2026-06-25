import Foundation

struct ProfileViewModel {
    func percentText(_ value: Double) -> String {
        "\(Int(value * 100))%"
    }
}

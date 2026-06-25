import Foundation

enum WishRedemptionResult: Equatable {
    case redeemed
    case insufficientPoints(shortage: Int)
}

struct WishService {
    func requiredPoints(forEstimatedAmount amount: Double) -> Int {
        max(Int(amount * 2), 1)
    }

    func redeem(wish: Wish, availablePoints: Int) -> WishRedemptionResult {
        guard availablePoints >= wish.requiredPoints else {
            return .insufficientPoints(shortage: wish.requiredPoints - availablePoints)
        }
        return .redeemed
    }
}

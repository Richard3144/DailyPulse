import XCTest
@testable import DailyPulse

final class WishServiceTests: XCTestCase {
    func testRequiredPointsUsesEstimatedAmountMultiplier() {
        let service = WishService()
        XCTAssertEqual(service.requiredPoints(forEstimatedAmount: 500), 1000)
    }

    func testRedeemSucceedsWhenPointsAreEnough() {
        let service = WishService()
        let wish = Wish(id: UUID(), title: "Movie", description: "", requiredPoints: 120, estimatedAmount: 60, isCustom: false, isRedeemed: false, redeemedAt: nil, imagePath: nil, note: "")
        XCTAssertEqual(service.redeem(wish: wish, availablePoints: 120), .redeemed)
    }

    func testRedeemReportsShortageWhenPointsAreNotEnough() {
        let service = WishService()
        let wish = Wish(id: UUID(), title: "Book", description: "", requiredPoints: 60, estimatedAmount: 30, isCustom: false, isRedeemed: false, redeemedAt: nil, imagePath: nil, note: "")
        XCTAssertEqual(service.redeem(wish: wish, availablePoints: 45), .insufficientPoints(shortage: 15))
    }
}

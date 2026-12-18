import XCTest

final class OfflineGameTests: XCTestCase {
    func testThreePuzzleGamesFromDiscovery() {
        continueAfterFailure = false
        let app = XCUIApplication(bundleIdentifier: "dev.nhachoi.app")
        app.launch()

        func tap(_ button: XCUIElement, scrollUp: Bool = true) {
            XCTAssertTrue(button.waitForExistence(timeout: 10), "Missing button: \(button)")
            for _ in 0..<8 {
                if button.isHittable { break }
                if scrollUp { app.swipeUp() } else { app.swipeDown() }
            }
            XCTAssertTrue(button.isHittable, "Button is outside the viewport: \(button)")
            if button.isHittable { button.tap() }
        }

        func open(_ title: String) {
            tap(app.buttons["Chơi \(title)"])
            let first = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Màn 1:")).firstMatch
            tap(first, scrollUp: false)
        }

        func backToDiscovery() {
            tap(app.buttons["Khám phá"].firstMatch, scrollUp: false)
        }

        open("Rạp Bóng Giấy")
        tap(app.switches["Hàng 2, cột 2"])
        tap(app.switches["Hàng 3, cột 3"])
        tap(app.switches["Tầng 2"], scrollUp: false)
        tap(app.switches["Hàng 2, cột 1"])
        tap(app.switches["Tầng 3"], scrollUp: false)
        tap(app.switches["Hàng 2, cột 1"])
        XCTAssertTrue(app.buttons["Màn tiếp theo"].waitForExistence(timeout: 5))
        backToDiscovery()

        open("Bưu Thiếp Gấp")
        for edge in ["trái", "phải", "dưới", "trên"] {
            tap(app.buttons["Gấp mép \(edge)"], scrollUp: edge != "trên")
        }
        XCTAssertTrue(app.buttons["Màn tiếp theo"].waitForExistence(timeout: 5))
        backToDiscovery()

        open("Tiệm Băng Tua Ngược")
        tap(app.buttons["Đi xuống"])
        tap(app.buttons["Đi phải"])
        tap(app.buttons["Tua lại"])
        for _ in 0..<5 { tap(app.buttons["Đi phải"]) }
        XCTAssertTrue(app.buttons["Màn tiếp theo"].waitForExistence(timeout: 5))
    }

    func testBundledGameSurvivesColdStart() {
        let app = XCUIApplication(bundleIdentifier: "dev.nhachoi.app")
        app.launch()
        let resume = app.buttons["Tiếp tục ván"]
        let play = app.buttons["Chơi Cờ tỷ phú"]
        XCTAssertTrue(play.waitForExistence(timeout: 15))
        if resume.exists {
            resume.tap()
        } else {
            play.tap()
            let name = app.textFields["Tên của bạn"]
            XCTAssertTrue(name.waitForExistence(timeout: 10))
            name.tap()
            name.typeText("Thử iOS")
            let done = app.buttons["Done"]
            if done.exists { done.tap() }
            let start = app.buttons["Bắt đầu ván"]
            for _ in 0..<4 where !start.isHittable { app.swipeUp() }
            start.tap()
        }
        let board = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Xuất phát")).firstMatch
        XCTAssertTrue(board.waitForExistence(timeout: 15))
        guard board.exists else { return }
        XCTAssertTrue(app.staticTexts["Đã lưu"].waitForExistence(timeout: 15))
        XCUIDevice.shared.press(.home)
        app.activate()
        XCTAssertTrue(board.waitForExistence(timeout: 15))
        XCTAssertTrue(app.staticTexts["Đã lưu"].waitForExistence(timeout: 15))
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.lifetime = .keepAlways
        add(attachment)
        app.terminate()
        app.launch()
        XCTAssertTrue(resume.waitForExistence(timeout: 15))
        resume.tap()
        XCTAssertTrue(board.waitForExistence(timeout: 15))
        XCTAssertTrue(app.staticTexts["Đã lưu"].waitForExistence(timeout: 15))
    }
}

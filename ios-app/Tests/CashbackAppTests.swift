//
//  CashbackAppTests.swift
//  CashbackAppTests
//
//  Created on 8/2/2026.
//

import XCTest
@testable import CashbackApp

final class CashbackAppTests: XCTestCase {
    
    override func setUpWithError() throws {
        // Put setup code here
    }
    
    override func tearDownWithError() throws {
        // Put teardown code here
    }
    
    // MARK: - Validator Tests
    
    func testValidEmail() {
        XCTAssertTrue(Validators.isValidEmail("test@example.com"))
        XCTAssertTrue(Validators.isValidEmail("user.name@domain.co.vn"))
        XCTAssertFalse(Validators.isValidEmail("invalid"))
        XCTAssertFalse(Validators.isValidEmail("@domain.com"))
        XCTAssertFalse(Validators.isValidEmail(""))
    }
    
    func testValidPassword() {
        XCTAssertTrue(Validators.isValidPassword("123456"))
        XCTAssertTrue(Validators.isValidPassword("password123"))
        XCTAssertFalse(Validators.isValidPassword("12345"))
        XCTAssertFalse(Validators.isValidPassword(""))
    }
    
    func testValidPhone() {
        XCTAssertTrue(Validators.isValidPhone("0901234567"))
        XCTAssertTrue(Validators.isValidPhone("0123456789"))
        XCTAssertFalse(Validators.isValidPhone("123456789"))
        XCTAssertFalse(Validators.isValidPhone("090123456"))
    }
    
    // MARK: - Model Tests
    
    func testUserDisplayName() {
        // Test with full name
        let userWithName = User(
            id: 1,
            email: "test@example.com",
            fullName: "Nguyen Van A",
            phone: nil,
            balance: 100000,
            pendingBalance: 0,
            referralCode: nil,
            isVerified: true,
            avatarUrl: nil,
            rank: nil,
            createdAt: Date()
        )
        XCTAssertEqual(userWithName.displayName, "Nguyen Van A")
        
        // Test without full name
        let userWithoutName = User(
            id: 2,
            email: "john@example.com",
            fullName: nil,
            phone: nil,
            balance: 0,
            pendingBalance: 0,
            referralCode: nil,
            isVerified: false,
            avatarUrl: nil,
            rank: nil,
            createdAt: Date()
        )
        XCTAssertEqual(userWithoutName.displayName, "john")
    }
    
    func testCanWithdraw() {
        let userCanWithdraw = User(
            id: 1,
            email: "test@example.com",
            fullName: nil,
            phone: nil,
            balance: 50000,
            pendingBalance: 0,
            referralCode: nil,
            isVerified: true,
            avatarUrl: nil,
            rank: nil,
            createdAt: Date()
        )
        XCTAssertTrue(userCanWithdraw.canWithdraw)
        
        let userCannotWithdraw = User(
            id: 2,
            email: "test@example.com",
            fullName: nil,
            phone: nil,
            balance: 49999,
            pendingBalance: 0,
            referralCode: nil,
            isVerified: true,
            avatarUrl: nil,
            rank: nil,
            createdAt: Date()
        )
        XCTAssertFalse(userCannotWithdraw.canWithdraw)
    }
    
    // MARK: - Performance Tests
    
    func testPerformanceExample() throws {
        self.measure {
            // Put performance test code here
            _ = Validators.isValidEmail("test@example.com")
        }
    }
}

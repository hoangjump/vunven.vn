// swift-tools-version:5.9
// The swift-tools-version declares the minimum version of Swift required to build this package.

import PackageDescription

let package = Package(
    name: "CashbackApp",
    platforms: [
        .iOS(.v17),
        .macOS(.v14)
    ],
    products: [
        .library(
            name: "CashbackApp",
            targets: ["CashbackApp"]
        ),
    ],
    dependencies: [],
    targets: [
        .target(
            name: "CashbackApp",
            dependencies: [],
            path: "CashbackApp",
            exclude: ["Info.plist"],
            resources: [
                .process("Resources/Assets.xcassets")
            ]
        ),
        .testTarget(
            name: "CashbackAppTests",
            dependencies: ["CashbackApp"],
            path: "Tests"
        ),
    ]
)

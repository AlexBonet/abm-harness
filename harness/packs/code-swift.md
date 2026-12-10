# Pack: code-swift

> **Summary:** how the code checks read Swift projects. Installed when `Package.swift`, an `.xcodeproj` or `.swift` files are detected, or with `--packs code-swift`.

## What the checks use

- Sources: `.swift` files outside `build/`, `Pods/`, `DerivedData/`, `Vendor/` and hidden folders; tests: folders named `Tests` or ending in `Tests` (`MacplusTests/`) and `*Tests.swift`.
- Domain folder: any folder named `Domain`; forbidden imports: `SwiftUI`, `UIKit`, `AppKit`, `Cocoa`, `CoreData`, `SwiftData`, `WebKit`, `MapKit`, `AVKit`, `CloudKit`, GRDB, SQLite, Firebase, Supabase, Alamofire. `Foundation` is allowed.
- Comments: `//`, `///`, `/* */`; `// MARK:` counts as a comment. Allowed: `swiftlint:`, `swift-tools-version` (first line of `Package.swift`), `sourcery:`, `SPDX`.
- `Any`: `: Any`, `[String: Any]`, `as Any`, `as? Any`, `[Any]`, `<Any>`; `AnyObject`, `AnyView`, `AnyHashable`, `any Protocol` and names that contain "Any" are not flagged.
- UI text: COD-05 is not evaluated for Swift and reports NOT RUN. A literal in `Text("...")` is the key of the project's string catalog (`.xcstrings`), so a grep cannot tell a good key from a hardcoded string.
- Signatures: top-level `func name(params)` with an optional `public`, `internal`, `@MainActor` or `@discardableResult` prefix; `private` and `fileprivate` functions and methods inside types are excluded.

## Verify command

- `swift test` or `xcodebuild test` plus the project's linter (for example `swiftlint`).

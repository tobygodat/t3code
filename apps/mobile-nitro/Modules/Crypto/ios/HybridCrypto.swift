internal import NitroModules
import Foundation
import Security

final class HybridCrypto: HybridCryptoSpec {
  func randomUUID() throws -> String {
    return UUID().uuidString.lowercased()
  }

  func randomBytesHex(byteCount: Double) throws -> String {
    var bytes = [UInt8](repeating: 0, count: Int(byteCount))
    let status = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
    guard status == errSecSuccess else { throw RuntimeError.error(withMessage: "SecRandomCopyBytes failed with \(status).") }
    return bytes.map { String(format: "%02x", $0) }.joined()
  }
}

internal import NitroModules
import CryptoKit
import Foundation
import Security

final class HybridCrypto: HybridCryptoSpec {
  func randomUUID() throws -> String {
    return UUID().uuidString.lowercased()
  }

  func randomBytesHex(byteCount: Double) throws -> String {
    var bytes = [UInt8](repeating: 0, count: Int(byteCount))
    let status = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
    guard status == errSecSuccess else { throw RuntimeError("SecRandomCopyBytes failed with \(status).") }
    return Self.hex(bytes)
  }

  func digestHex(algorithm: DigestAlgorithm, dataHex: String) throws -> String {
    let data = try Self.bytes(dataHex)
    switch algorithm {
    case .md5: return Self.hex(Insecure.MD5.hash(data: data))
    case .sha1: return Self.hex(Insecure.SHA1.hash(data: data))
    case .sha256: return Self.hex(SHA256.hash(data: data))
    case .sha384: return Self.hex(SHA384.hash(data: data))
    case .sha512: return Self.hex(SHA512.hash(data: data))
    }
  }

  func generateP256KeyHex() throws -> any Promise<String> {
    return .parallel {
      let key = P256.Signing.PrivateKey()
      return Self.hex(key.rawRepresentation + key.publicKey.x963Representation)
    }
  }

  func p256KeyMatches(privateKeyHex: String, publicKeyHex: String) throws -> any Promise<Bool> {
    return .parallel {
      let key = try P256.Signing.PrivateKey(rawRepresentation: Self.bytes(privateKeyHex))
      return try key.publicKey.x963Representation == Self.bytes(publicKeyHex)
    }
  }

  func signP256Hex(privateKeyHex: String, inputHex: String) throws -> any Promise<String> {
    return .parallel {
      let key = try P256.Signing.PrivateKey(rawRepresentation: Self.bytes(privateKeyHex))
      return Self.hex(try key.signature(for: Self.bytes(inputHex)).rawRepresentation)
    }
  }

  private static func hex<Bytes: Sequence>(_ bytes: Bytes) -> String where Bytes.Element == UInt8 {
    return bytes.map { String(format: "%02x", $0) }.joined()
  }

  private static func bytes(_ hex: String) throws -> Data {
    guard hex.count % 2 == 0 else { throw RuntimeError("Hex input has an odd length.") }
    var data = Data(capacity: hex.count / 2)
    var index = hex.startIndex
    while index < hex.endIndex {
      let next = hex.index(index, offsetBy: 2)
      guard let byte = UInt8(hex[index..<next], radix: 16) else { throw RuntimeError("Hex input is invalid.") }
      data.append(byte)
      index = next
    }
    return data
  }
}

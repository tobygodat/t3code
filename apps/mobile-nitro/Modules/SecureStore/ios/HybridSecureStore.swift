internal import NitroModules
import Foundation
import Security

final class HybridSecureStore: HybridSecureStoreSpec {
  func getItem(key: String) throws -> String? {
    var query = baseQuery(key)
    query[kSecReturnData] = true
    query[kSecMatchLimit] = kSecMatchLimitOne
    var result: AnyObject?
    let status = SecItemCopyMatching(query as CFDictionary, &result)
    if status == errSecItemNotFound { return nil }
    guard status == errSecSuccess, let data = result as? Data else { throw failure("read", key, status) }
    return String(decoding: data, as: UTF8.self)
  }

  func setItem(key: String, value: String) throws {
    let data = Data(value.utf8)
    let update: [CFString: Any] = [kSecValueData: data, kSecAttrAccessible: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
    var status = SecItemUpdate(baseQuery(key) as CFDictionary, update as CFDictionary)
    if status == errSecItemNotFound {
      status = SecItemAdd(baseQuery(key).merging(update) { $1 } as CFDictionary, nil)
    }
    guard status == errSecSuccess else { throw failure("write", key, status) }
  }

  func deleteItem(key: String) throws {
    let status = SecItemDelete(baseQuery(key) as CFDictionary)
    guard status == errSecSuccess || status == errSecItemNotFound else { throw failure("delete", key, status) }
  }

  // Matches expo-secure-store's item layout (service "app:no-auth", key as account), so secrets
  // written by the React Native app stay readable after the switch.
  private func baseQuery(_ key: String) -> [CFString: Any] {
    let account = Data(key.utf8)
    return [kSecClass: kSecClassGenericPassword, kSecAttrService: "app:no-auth", kSecAttrGeneric: account, kSecAttrAccount: account]
  }

  private func failure(_ action: String, _ key: String, _ status: OSStatus) -> RuntimeError {
    return RuntimeError("Could not \(action) secure item \"\(key)\" (OSStatus \(status)).")
  }
}

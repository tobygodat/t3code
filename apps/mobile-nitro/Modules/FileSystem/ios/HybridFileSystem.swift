internal import NitroModules
import Foundation

final class HybridFileSystem: HybridFileSystemSpec {
  private let files = FileManager.default

  var documentDirectory: String {
    return files.urls(for: .documentDirectory, in: .userDomainMask)[0].path
  }

  var cacheDirectory: String {
    return files.urls(for: .cachesDirectory, in: .userDomainMask)[0].path
  }

  func info(path: String) throws -> FileInfo {
    var isDirectory: ObjCBool = false
    guard files.fileExists(atPath: path, isDirectory: &isDirectory) else {
      return FileInfo(exists: false, isDirectory: false, size: 0)
    }
    let size = (try? files.attributesOfItem(atPath: path)[.size] as? NSNumber)?.doubleValue ?? 0
    return FileInfo(exists: true, isDirectory: isDirectory.boolValue, size: isDirectory.boolValue ? 0 : size)
  }

  func readText(path: String) throws -> any Promise<String> {
    return .parallel {
      try String(contentsOfFile: path, encoding: .utf8)
    }
  }

  func readBase64(path: String) throws -> any Promise<String> {
    return .parallel {
      try Data(contentsOf: URL(fileURLWithPath: path)).base64EncodedString()
    }
  }

  func writeText(path: String, text: String) throws {
    try Data(text.utf8).write(to: URL(fileURLWithPath: path))
  }

  func writeBase64(path: String, base64: String) throws {
    guard let data = Data(base64Encoded: base64) else { throw RuntimeError("The base64 content is invalid.") }
    try data.write(to: URL(fileURLWithPath: path))
  }

  func remove(path: String) throws {
    guard files.fileExists(atPath: path) else { return }
    try files.removeItem(atPath: path)
  }

  func makeDirectory(path: String) throws {
    try files.createDirectory(atPath: path, withIntermediateDirectories: true)
  }

  func list(path: String) throws -> [String] {
    return try files.contentsOfDirectory(atPath: path)
  }

  func copy(from: String, to: String) throws {
    try files.copyItem(atPath: from, toPath: to)
  }

  func move(from: String, to: String) throws {
    if files.fileExists(atPath: to) {
      _ = try files.replaceItemAt(URL(fileURLWithPath: to), withItemAt: URL(fileURLWithPath: from))
    } else {
      try files.moveItem(atPath: from, toPath: to)
    }
  }
}

internal import NitroModules
import Foundation
import SQLite3

private let SQLITE_TRANSIENT = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

final class HybridDatabase: HybridDatabaseSpec {
  private let queue = DispatchQueue(label: "com.t3tools.t3code.database")
  private var handle: OpaquePointer?

  init(name: String) throws {
    // Same location as expo-sqlite, so the React Native app's cache survives the switch.
    let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
      .appendingPathComponent("SQLite", isDirectory: true)
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    let path = directory.appendingPathComponent(name).path
    var connection: OpaquePointer?
    let flags = SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX
    guard sqlite3_open_v2(path, &connection, flags, nil) == SQLITE_OK else {
      let message = connection.map { String(cString: sqlite3_errmsg($0)) } ?? "unknown error"
      sqlite3_close(connection)
      throw RuntimeError("Could not open \(name): \(message)")
    }
    handle = connection
    try super.init()
  }

  deinit {
    sqlite3_close(handle)
  }

  func execute(sql: String) throws -> any Promise<Void> {
    return .parallel(queue) { [self] in
      let db = try open()
      var error: UnsafeMutablePointer<CChar>?
      guard sqlite3_exec(db, sql, nil, nil, &error) == SQLITE_OK else {
        let message = error.map { String(cString: $0) } ?? "unknown error"
        sqlite3_free(error)
        throw RuntimeError(message)
      }
    }
  }

  func query(sql: String, paramsJson: String) throws -> any Promise<String> {
    return .parallel(queue) { [self] in
      let statement = try prepare(sql, paramsJson)
      defer { sqlite3_finalize(statement) }
      var rows: [[String: Any]] = []
      while true {
        let status = sqlite3_step(statement)
        if status == SQLITE_DONE { break }
        guard status == SQLITE_ROW else { throw lastError() }
        var row: [String: Any] = [:]
        for column in 0..<sqlite3_column_count(statement) {
          let name = String(cString: sqlite3_column_name(statement, column))
          row[name] = value(statement, column)
        }
        rows.append(row)
      }
      let data = try JSONSerialization.data(withJSONObject: rows)
      return String(decoding: data, as: UTF8.self)
    }
  }

  func run(sql: String, paramsJson: String) throws -> any Promise<Double> {
    return .parallel(queue) { [self] in
      let statement = try prepare(sql, paramsJson)
      defer { sqlite3_finalize(statement) }
      var status = sqlite3_step(statement)
      while status == SQLITE_ROW { status = sqlite3_step(statement) }
      guard status == SQLITE_DONE else { throw lastError() }
      return Double(sqlite3_changes(handle))
    }
  }

  func beginTransaction() throws -> any Promise<Void> {
    return try execute(sql: "BEGIN EXCLUSIVE")
  }

  func commit() throws -> any Promise<Void> {
    return try execute(sql: "COMMIT")
  }

  func rollback() throws -> any Promise<Void> {
    return try execute(sql: "ROLLBACK")
  }

  func close() throws -> any Promise<Void> {
    return .parallel(queue) { [self] in
      sqlite3_close(handle)
      handle = nil
    }
  }

  private func open() throws -> OpaquePointer {
    guard let handle else { throw RuntimeError("The database is closed.") }
    return handle
  }

  private func lastError() -> RuntimeError {
    return RuntimeError(handle.map { String(cString: sqlite3_errmsg($0)) } ?? "The database is closed.")
  }

  private func prepare(_ sql: String, _ paramsJson: String) throws -> OpaquePointer {
    let db = try open()
    var statement: OpaquePointer?
    guard sqlite3_prepare_v2(db, sql, -1, &statement, nil) == SQLITE_OK, let statement else { throw lastError() }
    let params = try JSONSerialization.jsonObject(with: Data(paramsJson.utf8)) as? [Any] ?? []
    for (offset, param) in params.enumerated() {
      let index = Int32(offset + 1)
      switch param {
      case is NSNull:
        sqlite3_bind_null(statement, index)
      case let number as NSNumber where CFGetTypeID(number) == CFBooleanGetTypeID():
        sqlite3_bind_int64(statement, index, number.boolValue ? 1 : 0)
      case let number as NSNumber where CFNumberIsFloatType(number):
        sqlite3_bind_double(statement, index, number.doubleValue)
      case let number as NSNumber:
        sqlite3_bind_int64(statement, index, number.int64Value)
      case let text as String:
        sqlite3_bind_text(statement, index, text, -1, SQLITE_TRANSIENT)
      default:
        sqlite3_finalize(statement)
        throw RuntimeError("Unsupported SQLite parameter at position \(index).")
      }
    }
    return statement
  }

  private func value(_ statement: OpaquePointer, _ column: Int32) -> Any {
    switch sqlite3_column_type(statement, column) {
    case SQLITE_INTEGER: return sqlite3_column_int64(statement, column)
    case SQLITE_FLOAT: return sqlite3_column_double(statement, column)
    case SQLITE_TEXT: return String(cString: sqlite3_column_text(statement, column))
    case SQLITE_BLOB:
      let count = Int(sqlite3_column_bytes(statement, column))
      guard let bytes = sqlite3_column_blob(statement, column) else { return "" }
      return Data(bytes: bytes, count: count).base64EncodedString()
    default: return NSNull()
    }
  }
}

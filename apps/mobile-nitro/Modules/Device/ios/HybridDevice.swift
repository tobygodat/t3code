internal import NitroModules
import Foundation
import Network
import UIKit

final class HybridDevice: HybridDeviceSpec {
  private var appStateListeners: [UUID: any Callback<(AppStateStatus), Void>] = [:]
  private var networkListeners: [UUID: any Callback<(NetworkState), Void>] = [:]
  private var observers: [any NSObjectProtocol] = []
  private let monitor = NWPathMonitor()
  private var networkState = NetworkState(isConnected: true, type: .unknown)
  private var appState: AppStateStatus = .active

  override init() throws {
    try super.init()
    appState = Self.currentAppState()
    let center = NotificationCenter.default
    let transitions: [(Notification.Name, AppStateStatus)] = [
      (UIApplication.didBecomeActiveNotification, .active),
      (UIApplication.willResignActiveNotification, .inactive),
      (UIApplication.didEnterBackgroundNotification, .background),
    ]
    observers = transitions.map { name, state in
      center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in self?.setAppState(state) }
    }
    monitor.pathUpdateHandler = { [weak self] path in
      DispatchQueue.main.async { self?.setNetworkState(Self.networkState(path)) }
    }
    monitor.start(queue: DispatchQueue(label: "com.t3tools.t3code.network"))
  }

  deinit {
    monitor.cancel()
    observers.forEach(NotificationCenter.default.removeObserver)
  }

  var modelName: String {
    var info = utsname()
    uname(&info)
    return withUnsafeBytes(of: &info.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
  }

  var osVersion: String { UIDevice.current.systemVersion }
  var isTablet: Bool { UIDevice.current.userInterfaceIdiom == .pad }
  var appVersion: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "" }
  var buildNumber: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "" }
  var preferredLocales: [String] { Locale.preferredLanguages }

  func getAppState() throws -> AppStateStatus { appState }

  func addOnAppStateChangedListener(listener: any Callback<(AppStateStatus), Void>) throws -> ListenerSubscription {
    let id = UUID()
    appStateListeners[id] = listener
    return ListenerSubscription(remove: .native { [weak self] in self?.appStateListeners.removeValue(forKey: id) })
  }

  func getNetworkState() throws -> NetworkState { networkState }

  func addOnNetworkStateChangedListener(listener: any Callback<(NetworkState), Void>) throws -> ListenerSubscription {
    let id = UUID()
    networkListeners[id] = listener
    return ListenerSubscription(remove: .native { [weak self] in self?.networkListeners.removeValue(forKey: id) })
  }

  private func setAppState(_ state: AppStateStatus) {
    guard state != appState else { return }
    appState = state
    for listener in appStateListeners.values { listener.callAndForget(state) }
  }

  private func setNetworkState(_ state: NetworkState) {
    guard state.isConnected != networkState.isConnected || state.type != networkState.type else { return }
    networkState = state
    for listener in networkListeners.values { listener.callAndForget(state) }
  }

  private static func currentAppState() -> AppStateStatus {
    switch UIApplication.shared.applicationState {
    case .active: return .active
    case .inactive: return .inactive
    case .background: return .background
    @unknown default: return .active
    }
  }

  private static func networkState(_ path: NWPath) -> NetworkState {
    guard path.status == .satisfied else { return NetworkState(isConnected: false, type: .none) }
    let type: NetworkType =
      path.usesInterfaceType(.wifi) ? .wifi
      : path.usesInterfaceType(.cellular) ? .cellular
      : path.usesInterfaceType(.wiredEthernet) ? .ethernet
      : .other
    return NetworkState(isConnected: true, type: type)
  }
}

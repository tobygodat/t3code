internal import NitroModules
import UIKit

final class HybridDialog: HybridDialogSpec {
  func show(
    title: String,
    message: String?,
    buttons: [DialogButton],
    textField: DialogTextField?
  ) throws -> any Promise<DialogResult> {
    let promise = Promise___Dialog__DialogResult.pending()
    DispatchQueue.main.async {
      guard let presenter = Self.topViewController() else {
        promise.reject(error: RuntimeError("No view controller can present the dialog."))
        return
      }
      let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
      if let textField {
        alert.addTextField { field in
          field.placeholder = textField.placeholder
          field.text = textField.initialValue
          field.isSecureTextEntry = textField.secure
        }
      }
      var hasCancel = false
      for (index, button) in buttons.enumerated() {
        // UIKit throws when an alert has more than one cancel action.
        let style: UIAlertAction.Style
        switch button.style {
        case .cancel where !hasCancel:
          hasCancel = true
          style = .cancel
        case .destructive:
          style = .destructive
        default:
          style = .default
        }
        alert.addAction(UIAlertAction(title: button.text, style: style) { [weak alert] _ in
          promise.resolve(
            result: DialogResult(buttonIndex: Double(index), text: alert?.textFields?.first?.text))
        })
      }
      presenter.present(alert, animated: true)
    }
    return promise
  }

  private static func topViewController() -> UIViewController? {
    let windows = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap(\.windows)
    var top = (windows.first(where: \.isKeyWindow) ?? windows.first)?.rootViewController
    while let presented = top?.presentedViewController, !presented.isBeingDismissed {
      top = presented
    }
    return top
  }
}

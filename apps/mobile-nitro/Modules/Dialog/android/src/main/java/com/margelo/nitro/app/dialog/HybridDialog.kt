package com.margelo.nitro.app.dialog

import android.app.AlertDialog
import android.content.DialogInterface
import android.text.InputType
import android.widget.EditText
import android.widget.FrameLayout
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost

class HybridDialog : HybridDialogSpec() {
  override fun show(
    title: String,
    message: String?,
    buttons: Array<DialogButton>,
    textField: DialogTextField?,
  ): Promise<DialogResult> {
    val promise = Promise<DialogResult>()
    val activity = AndroidHost.activity
    activity.runOnUiThread {
      val input = textField?.let { field ->
        EditText(activity).apply {
          hint = field.placeholder
          setText(field.initialValue)
          inputType =
            if (field.secure) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            else InputType.TYPE_CLASS_TEXT
        }
      }
      var settled = false
      fun settle(index: Int) {
        if (settled) return
        settled = true
        promise.resolve(DialogResult(index.toDouble(), input?.text?.toString()))
      }
      val builder = AlertDialog.Builder(activity).setTitle(title).setOnDismissListener { settle(-1) }
      if (input != null) {
        val padding = (20 * activity.resources.displayMetrics.density).toInt()
        builder.setView(FrameLayout(activity).apply { setPadding(padding, 0, padding, 0); addView(input) })
      }
      if (buttons.size <= 3) {
        message?.let { builder.setMessage(it) }
        // AlertDialog has one slot per role: cancel takes negative, the last other button positive.
        val cancel = buttons.indexOfFirst { it.style == DialogButtonStyle.CANCEL }
        val others = buttons.indices.filter { it != cancel }
        val listener = { index: Int -> DialogInterface.OnClickListener { _, _ -> settle(index) } }
        if (cancel >= 0) builder.setNegativeButton(buttons[cancel].text, listener(cancel))
        others.lastOrNull()?.let { builder.setPositiveButton(buttons[it].text, listener(it)) }
        others.dropLast(1).firstOrNull()?.let { builder.setNeutralButton(buttons[it].text, listener(it)) }
      } else {
        // A list replaces the message, since AlertDialog can't show both.
        builder.setItems(buttons.map { it.text }.toTypedArray()) { _, index -> settle(index) }
      }
      builder.show()
    }
    return promise
  }

  companion object : HybridDialogSpec.Companion {
    override fun constructor() = HybridDialog()
  }
}

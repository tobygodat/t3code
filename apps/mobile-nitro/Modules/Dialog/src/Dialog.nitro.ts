import { Android, iOS, type HybridObject } from "nitro-core";

export * from "#nitro/Dialog";

export type DialogButtonStyle = "default" | "cancel" | "destructive";

export interface DialogButton {
  text: string;
  style: DialogButtonStyle;
}

export interface DialogTextField {
  placeholder?: string;
  initialValue?: string;
  secure: boolean;
}

export interface DialogResult {
  /** The pressed button's index, or -1 when the dialog was dismissed without a button. */
  buttonIndex: number;
  /** The text field's value, when the dialog has one. */
  text?: string;
}

/** Native alert dialogs: UIAlertController on iOS, AlertDialog on Android. */
@iOS({ language: "swift", implementation: { className: "HybridDialog" } })
@Android({ language: "kotlin", implementation: { className: "HybridDialog" } })
export declare class Dialog extends HybridObject {
  public constructor();
  show(
    title: string,
    message: string | undefined,
    buttons: DialogButton[],
    textField: DialogTextField | undefined,
  ): Promise<DialogResult>;
}

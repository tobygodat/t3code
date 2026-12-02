import type { AppStateStatus } from "app-device";
import { Platform as NitroPlatform } from "nitro-ui-core";
import { View as NitroView } from "nitro-ui-renderer";
import { createElement, type ReactNode } from "react";
import { device, dialog, secureStore } from "./host";

export type { AppStateStatus };
export type TurboModule = object;

export const Platform = {
  OS: NitroPlatform.OS,
  Version: NitroPlatform.OS === "android" ? Number(device.osVersion) : device.osVersion,
  select: <T>(values: { ios?: T; android?: T; native?: T; default?: T }): T | undefined =>
    values[NitroPlatform.OS] ?? values.native ?? values.default,
};

type AppStateEvent = "change" | "memoryWarning";

export const AppState = {
  get currentState(): AppStateStatus {
    return device.getAppState();
  },
  addEventListener(type: AppStateEvent, listener: (state: AppStateStatus) => void) {
    // NitroUI has no memory warning signal yet.
    if (type === "memoryWarning") return { remove() {} };
    return device.addOnAppStateChangedListener(listener);
  },
};

const LOCALE_STORE_PREFIX = "gt:";

// gt-react-native reads locales and persists the chosen locale through this TurboModule.
const modules: Record<string, object> = {
  GtReactNative: {
    getNativeLocales: () => device.preferredLocales,
    nativeStoreGet: (key: string) => secureStore.getItem(LOCALE_STORE_PREFIX + key) ?? null,
    nativeStoreSet: (key: string, value: string) =>
      secureStore.setItem(LOCALE_STORE_PREFIX + key, value),
  },
};

export const TurboModuleRegistry = {
  get: <T>(name: string) => (modules[name] as T | undefined) ?? null,
  getEnforcing<T>(name: string): T {
    const module = modules[name];
    if (module === undefined)
      throw new Error(`NitroUI has no stand-in for the native module ${name}.`);
    return module as T;
  },
};

export interface AlertButton {
  readonly text?: string;
  readonly onPress?: (value?: string) => void;
  readonly style?: "default" | "cancel" | "destructive";
}

export interface AlertOptions {
  readonly cancelable?: boolean;
  readonly onDismiss?: () => void;
}

type AlertType = "default" | "plain-text" | "secure-text" | "login-password";

function presentAlert(
  title: string,
  message: string | undefined,
  buttons: ReadonlyArray<AlertButton>,
  textField: { readonly initialValue?: string; readonly secure: boolean } | undefined,
  options: AlertOptions | undefined,
) {
  const shown = buttons.length > 0 ? buttons : [{ text: "OK" }];
  dialog
    .show(
      title,
      message,
      shown.map((button) => ({ text: button.text ?? "", style: button.style ?? "default" })),
      textField,
    )
    .then(
      ({ buttonIndex, text }) => {
        const button = shown[buttonIndex];
        if (button === undefined) options?.onDismiss?.();
        else button.onPress?.(text);
      },
      (error: unknown) => console.error(error),
    );
}

export const Alert = {
  alert: (
    title: string,
    message?: string,
    buttons: ReadonlyArray<AlertButton> = [],
    options?: AlertOptions,
  ) => presentAlert(title, message, buttons, undefined, options),
  prompt: (
    title: string,
    message?: string,
    callbackOrButtons?: ((text: string) => void) | ReadonlyArray<AlertButton>,
    type: AlertType = "plain-text",
    defaultValue?: string,
  ) => {
    const buttons =
      typeof callbackOrButtons === "function"
        ? [
            { text: "Cancel", style: "cancel" as const },
            { text: "OK", onPress: (value?: string) => callbackOrButtons(value ?? "") },
          ]
        : (callbackOrButtons ?? []);
    const textField =
      type === "default"
        ? undefined
        : { initialValue: defaultValue, secure: type === "secure-text" };
    presentAlert(title, message, buttons, textField, undefined);
  },
};

export const StyleSheet = {
  create: <T>(styles: T) => styles,
};

export function View({ children }: { children?: ReactNode; style?: unknown; className?: string }) {
  return createElement(NitroView, { layout: { flex: 1 } }, children);
}

export function ActivityIndicator() {
  return null;
}

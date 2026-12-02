import { Platform } from "nitro-ui-core";
import { randomUUID } from "./expo-crypto";
import { device } from "./host";

interface ExpoConfig {
  readonly name: string;
  readonly scheme: string;
  readonly version: string;
  readonly ios?: { readonly bundleIdentifier?: string };
  readonly android?: { readonly package?: string };
  readonly extra: {
    readonly appVariant: string;
    readonly iosPersonalTeamBuild: boolean;
    readonly relay: { readonly url: string | null };
    readonly clerk: { readonly publishableKey: string | null; readonly jwtTemplate: string | null };
  };
}

const bundleId = "com.t3tools.t3code.nitro";

const expoConfig: ExpoConfig = {
  name: "T3 Code",
  scheme: "t3code",
  version: device.appVersion,
  ...(Platform.OS === "ios"
    ? { ios: { bundleIdentifier: bundleId } }
    : { android: { package: bundleId } }),
  extra: {
    appVariant: process.env.APP_VARIANT ?? "development",
    iosPersonalTeamBuild: false,
    relay: { url: process.env.T3CODE_RELAY_URL ?? null },
    clerk: {
      publishableKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? null,
      jwtTemplate: process.env.EXPO_PUBLIC_CLERK_JWT_TEMPLATE ?? null,
    },
  },
};

const Constants = {
  expoConfig,
  sessionId: randomUUID(),
  deviceName: device.modelName,
};

export default Constants;

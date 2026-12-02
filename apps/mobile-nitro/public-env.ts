import { loadRepoEnv } from "../../scripts/lib/public-config.ts";

const env = loadRepoEnv();

export default Object.fromEntries(
  Object.entries(env).filter(
    ([name]) =>
      name.startsWith("EXPO_PUBLIC_") || name === "T3CODE_RELAY_URL" || name === "APP_VARIANT",
  ),
);

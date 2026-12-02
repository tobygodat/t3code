// React Navigation reads route types from this global.
declare namespace ReactNavigation {
  interface RootParamList {
    Environments: undefined;
    ConnectEnvironment: undefined;
    Thread: { readonly environmentId: string; readonly threadId: string };
    /** Named by shared apps/mobile code; the account screen arrives with Clerk sign-in. */
    SettingsAuth: undefined;
  }
}

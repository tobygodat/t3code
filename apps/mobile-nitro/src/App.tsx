import { RegistryContext } from "@effect/atom-react";
import { NavigationContainer } from "nitro-ui-navigation";
import { I18nProvider } from "../../mobile/src/i18n/I18nProvider";
import { appAtomRegistry } from "../../mobile/src/state/atom-registry";
import { RootTabs } from "./navigation/RootTabs";
import { ThemeProvider } from "./theme/ThemeProvider";

export function App() {
  return (
    <RegistryContext.Provider value={appAtomRegistry}>
      <I18nProvider>
        <ThemeProvider>
          <NavigationContainer>
            <RootTabs />
          </NavigationContainer>
        </ThemeProvider>
      </I18nProvider>
    </RegistryContext.Provider>
  );
}

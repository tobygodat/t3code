import { msg, useGT, useMessages } from "gt-react-native";
import { Platform } from "nitro-ui-core";
import {
  createBottomTabNavigator,
  createStackNavigator,
  type TabBarIcon,
} from "nitro-ui-navigation";
import { View } from "nitro-ui-renderer";
import {
  NAVIGATION_TAB_LABELS,
  NAVIGATION_TAB_ORDER,
} from "../../../mobile/src/features/layout/workspace/navigation-tab-order";
import { ConnectEnvironmentScreen } from "../features/connection/ConnectEnvironmentScreen";
import { EnvironmentsScreen } from "../features/connection/EnvironmentsScreen";
import { SettingsScreen } from "../features/settings/SettingsScreen";
import { ThreadListScreen } from "../features/threads/ThreadListScreen";
import { ThreadScreen } from "../features/threads/ThreadScreen";
import { AppText } from "../theme/AppText";
import { useTheme } from "../theme/ThemeProvider";

type RootTab = (typeof NAVIGATION_TAB_ORDER)[number] | "settings";

const ROOT_TABS: ReadonlyArray<RootTab> = [...NAVIGATION_TAB_ORDER, "settings"];

// apps/mobile names two tabs differently on iOS; the same msg() text reuses its translations.
const TAB_LABELS: Readonly<Record<RootTab, string>> = {
  ...NAVIGATION_TAB_LABELS,
  ...(Platform.OS === "ios"
    ? {
        threads: msg("Chats", { $context: "navigation tab, list of chat threads" }),
        pullRequests: msg("PRs", { $context: "navigation tab, pull requests" }),
      }
    : {}),
  settings: msg("Settings"),
};

// Android tabs need drawable icons, which arrive with the tab bar design; titles carry them until then.
const TAB_ICONS: Readonly<Record<RootTab, TabBarIcon | undefined>> = Platform.select({
  ios: {
    threads: { sfSymbol: "text.bubble" },
    pullRequests: { sfSymbol: "arrow.triangle.pull" },
    issues: { sfSymbol: "smallcircle.filled.circle" },
    usage: { sfSymbol: "chart.bar.xaxis" },
    settings: { sfSymbol: "gearshape" },
  },
  android: {
    threads: undefined,
    pullRequests: undefined,
    issues: undefined,
    usage: undefined,
    settings: undefined,
  },
});

const Tabs = createBottomTabNavigator();

/** Placeholder root page for a tab until its screens are rebuilt on NitroUI. */
function TabRootScreen(props: { readonly tab: RootTab }) {
  const t = useMessages();
  const { colors } = useTheme();
  return (
    <View
      style={{ background: colors["--color-screen"] }}
      layout={{ flex: 1, justifyContent: "center", alignItems: "center" }}
    >
      <AppText variant="title" tone="foreground-muted">
        {t(TAB_LABELS[props.tab])}
      </AppText>
    </View>
  );
}

function TabStack(props: { readonly tab: RootTab }) {
  const t = useMessages();
  const gt = useGT();
  const { colors } = useTheme();
  const Stack = stacks[props.tab];
  const headerTintColor = colors["--color-header-foreground"];
  return (
    <Stack.Navigator>
      <Stack.Screen name={props.tab} options={{ title: t(TAB_LABELS[props.tab]), headerTintColor }}>
        {() =>
          props.tab === "settings" ? (
            <SettingsScreen />
          ) : props.tab === "threads" ? (
            <ThreadListScreen />
          ) : (
            <TabRootScreen tab={props.tab} />
          )
        }
      </Stack.Screen>
      {props.tab === "settings" ? (
        <>
          <Stack.Screen
            name="Environments"
            component={EnvironmentsScreen}
            options={{ title: gt("Environments"), headerTintColor }}
          />
          <Stack.Screen
            name="ConnectEnvironment"
            component={ConnectEnvironmentScreen}
            options={{ title: gt("Add environment"), headerTintColor }}
          />
        </>
      ) : props.tab === "threads" ? (
        <Stack.Screen
          name="Thread"
          component={ThreadScreen}
          options={{ title: "", headerTintColor }}
        />
      ) : null}
    </Stack.Navigator>
  );
}

// Each tab owns a stack so drilling in keeps the tab bar, as apps/mobile's workspace tabs do.
const stacks = Object.fromEntries(ROOT_TABS.map((tab) => [tab, createStackNavigator()])) as Record<
  RootTab,
  ReturnType<typeof createStackNavigator>
>;

export function RootTabs() {
  const t = useMessages();
  return (
    <Tabs.Navigator>
      {ROOT_TABS.map((tab) => (
        <Tabs.Screen
          key={tab}
          name={`${tab}Tab`}
          options={{ title: t(TAB_LABELS[tab]), tabBarIcon: TAB_ICONS[tab] }}
        >
          {() => <TabStack tab={tab} />}
        </Tabs.Screen>
      ))}
    </Tabs.Navigator>
  );
}

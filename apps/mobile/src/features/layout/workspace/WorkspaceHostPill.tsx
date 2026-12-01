import type { EnvironmentId } from "@t3tools/contracts";
import type { MenuAction } from "@react-native-menu/menu";
import { GlassView } from "expo-glass-effect";
import { useGT, useMessages } from "gt-react-native";
import { useMemo } from "react";
import { Platform, Pressable, View } from "react-native";
import { withUniwind } from "uniwind";

import { SymbolView } from "../../../components/ui/AppSymbol";
import { AppText as Text } from "../../../components/ui/AppText";
import { Menu } from "../../../components/ui/Menu";
import { useAndroidControlSizing } from "../../../components/ui/useAndroidControlSizing";
import { NATIVE_LIQUID_GLASS_SUPPORTED } from "../../../native/native-glass";
import { useWorkspaceState } from "../../../state/workspace";
import {
  ConnectionStatusDot,
  type ConnectionStatusDotState,
} from "../../connection/ConnectionStatusDot";
import { environmentStatusText } from "../../connection/environmentStatusText";
import { homeListFilterEnvironments } from "../../home/home-list-filter-menu";
import { useHomeListOptions } from "../../home/home-list-options";
import { useAppearancePreferences } from "../../settings/appearance/AppearancePreferencesProvider";

const ALL_ENVIRONMENTS_ACTION_ID = "environment:all";
const MANAGE_ENVIRONMENTS_ACTION_ID = "environment:manage";

const HostPillGlass = withUniwind(GlassView, {
  style: { fromClassName: "className" },
});

function environmentActionId(environmentId: EnvironmentId): string {
  return `environment:${environmentId}`;
}

export function WorkspaceHostPill(props: {
  readonly maxWidth: number;
  readonly onOpenEnvironments: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const { scale } = useAndroidControlSizing();
  const { themeAppearance } = useAppearancePreferences();
  const { environments: workspaceEnvironments, state } = useWorkspaceState();

  const environments = useMemo(
    () => homeListFilterEnvironments(workspaceEnvironments),
    [workspaceEnvironments],
  );
  const availableEnvironmentIds = useMemo(
    () => new Set(environments.map((environment) => environment.environmentId)),
    [environments],
  );
  const { options, setSelectedEnvironmentId } = useHomeListOptions(availableEnvironmentIds);
  const selectedEnvironmentId = options.selectedEnvironmentId;

  const environmentById = useMemo(
    () =>
      new Map(workspaceEnvironments.map((environment) => [environment.environmentId, environment])),
    [workspaceEnvironments],
  );

  const selectedEnvironment =
    environments.length === 1
      ? environments[0]
      : environments.find((environment) => environment.environmentId === selectedEnvironmentId);

  const label =
    environments.length === 0
      ? gt("Environments")
      : (selectedEnvironment?.label ?? gt("All environments"));

  const dotState: ConnectionStatusDotState =
    state.networkStatus === "offline"
      ? "offline"
      : selectedEnvironment !== undefined
        ? selectedEnvironment.connectionState
        : state.connectionState;

  const pillMaxWidth = Math.min(props.maxWidth, 224);
  const pillHeight = Math.round(36 * scale);

  const content = (
    <>
      <View className="-ml-0.5 shrink-0">
        <ConnectionStatusDot state={dotState} pulse={false} size={Math.round(7 * scale)} />
      </View>
      <Text
        allowFontScaling={Platform.OS === "ios"}
        maxFontSizeMultiplier={1.25}
        numberOfLines={1}
        ellipsizeMode="tail"
        className="shrink font-t3-medium text-foreground"
        style={{ fontSize: 14 * scale, letterSpacing: -0.2 * scale }}
      >
        {label}
      </Text>
      {environments.length > 0 ? (
        <SymbolView
          name="chevron.down"
          size={Math.round(10 * scale)}
          tintColorClassName="accent-icon-muted"
          type="monochrome"
          weight="semibold"
        />
      ) : null}
    </>
  );

  const pillBody = NATIVE_LIQUID_GLASS_SUPPORTED ? (
    <HostPillGlass
      isInteractive
      glassEffectStyle="regular"
      colorScheme={themeAppearance}
      className="flex-row items-center rounded-full"
      style={{
        height: pillHeight,
        maxWidth: pillMaxWidth,
        paddingLeft: 9,
        paddingRight: 11,
        gap: 5,
      }}
    >
      {content}
    </HostPillGlass>
  ) : (
    <View
      className="flex-row items-center rounded-full border border-border bg-surface"
      style={{
        height: pillHeight,
        maxWidth: pillMaxWidth,
        paddingLeft: 9,
        paddingRight: 11,
        gap: 5,
      }}
    >
      {content}
    </View>
  );

  if (environments.length === 0) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={gt("Environments")}
        accessibilityHint={gt("Opens environment settings")}
        hitSlop={6}
        onPress={props.onOpenEnvironments}
        className="self-start active:opacity-75"
      >
        {pillBody}
      </Pressable>
    );
  }

  const hostActions: MenuAction[] = [];
  if (environments.length > 1) {
    hostActions.push({
      id: ALL_ENVIRONMENTS_ACTION_ID,
      title: gt("All environments"),
      state: selectedEnvironmentId === null ? "on" : "off",
    });
  }

  for (const environment of environments) {
    const details = environmentById.get(environment.environmentId);
    const subtitle = details
      ? environmentStatusText(
          {
            phase: details.connectionState,
            error: details.connectionError,
            ...(details.i18nConnectionError === undefined
              ? {}
              : { i18nError: details.i18nConnectionError }),
            traceId: details.connectionErrorTraceId,
          },
          m,
        )
      : undefined;
    hostActions.push({
      id: environmentActionId(environment.environmentId),
      title: environment.label,
      subtitle,
      state:
        environments.length === 1 || environment.environmentId === selectedEnvironmentId
          ? "on"
          : "off",
    });
  }

  const menuActions: MenuAction[] = [
    {
      id: "hosts",
      title: "",
      displayInline: true,
      subactions: hostActions,
    },
    {
      id: MANAGE_ENVIRONMENTS_ACTION_ID,
      title: gt("Environments"),
      image: Platform.select({ ios: "slider.horizontal.3" }),
    },
  ];

  const handleAction = (id: string) => {
    if (id === MANAGE_ENVIRONMENTS_ACTION_ID) {
      props.onOpenEnvironments();
      return;
    }
    if (id === ALL_ENVIRONMENTS_ACTION_ID) {
      setSelectedEnvironmentId(null);
      return;
    }
    const target = environments.find(
      (environment) => environmentActionId(environment.environmentId) === id,
    );
    if (target && environments.length > 1) {
      setSelectedEnvironmentId(target.environmentId);
    }
  };

  return (
    <View className="self-start">
      <Menu
        actions={menuActions}
        onPressAction={({ nativeEvent }) => handleAction(nativeEvent.event)}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={gt("Opens environment settings")}
          hitSlop={6}
        >
          {pillBody}
        </Pressable>
      </Menu>
    </View>
  );
}

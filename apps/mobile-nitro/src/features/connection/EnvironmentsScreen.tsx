import { useNavigation } from "@react-navigation/core";
import type { EnvironmentId } from "@t3tools/contracts";
import { msg, useGT, useMessages } from "gt-react-native";
import { ScrollView, ScrollViewContent } from "nitro-ui-renderer";
import * as Dialog from "../../../../mobile/src/components/ui/Dialog";
import { environmentStatusText } from "../../../../mobile/src/features/connection/environmentStatusText";
import type { MessageResolver } from "../../../../mobile/src/i18n/messages";
import type { ConnectedEnvironmentSummary } from "../../../../mobile/src/state/remote-runtime-types";
import { useRemoteConnections } from "../../../../mobile/src/state/use-remote-environment-registry";
import { AppText } from "../../theme/AppText";
import { useTheme } from "../../theme/ThemeProvider";
import { GroupedRow, GroupedSection } from "../../ui/GroupedList";

// Mirrors apps/mobile's ConnectionEnvironmentRow status line.
function statusText(environment: ConnectedEnvironmentSummary, resolve: MessageResolver): string {
  if (!environment.isEnabled && environment.connectionState !== "unsupported") {
    return resolve(msg("Off", { $context: "environment is switched off" }));
  }
  return environmentStatusText(
    {
      phase: environment.connectionState,
      error: environment.connectionError,
      ...(environment.i18nConnectionError === undefined
        ? {}
        : { i18nError: environment.i18nConnectionError }),
      traceId: environment.connectionErrorTraceId,
    },
    resolve,
  );
}

export function EnvironmentsScreen() {
  const gt = useGT();
  const t = useMessages();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const {
    connectedEnvironments,
    onReconnectEnvironment,
    onRemoveEnvironmentPress,
    onSetEnvironmentEnabled,
  } = useRemoteConnections();

  const showActions = (environment: ConnectedEnvironmentSummary) => {
    const id: EnvironmentId = environment.environmentId;
    Dialog.alert(environment.environmentLabel, environment.displayUrl, [
      ...(environment.isEnabled
        ? [{ text: gt("Reconnect"), onPress: () => void onReconnectEnvironment(id) }]
        : [{ text: gt("Turn on"), onPress: () => void onSetEnvironmentEnabled(id, true) }]),
      { text: gt("Remove"), style: "destructive", onPress: () => onRemoveEnvironmentPress(id) },
      { text: gt("Cancel"), style: "cancel" },
    ]);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ background: colors["--color-screen"] }}
    >
      <ScrollViewContent layout={{ padding: 16, gap: 24 }}>
        {connectedEnvironments.length === 0 ? (
          <AppText tone="foreground-secondary">
            {gt(
              "For machines on your local network or tailnet. The machine keeps its own provider credentials.",
            )}
          </AppText>
        ) : (
          <GroupedSection title={gt("Environments")}>
            {connectedEnvironments.map((environment) => (
              <GroupedRow
                key={environment.environmentId}
                title={environment.environmentLabel}
                subtitle={statusText(environment, t)}
                onPress={() => showActions(environment)}
              />
            ))}
          </GroupedSection>
        )}
        <GroupedSection>
          <GroupedRow
            title={gt("Add environment")}
            onPress={() => navigation.navigate("ConnectEnvironment")}
          />
        </GroupedSection>
      </ScrollViewContent>
    </ScrollView>
  );
}

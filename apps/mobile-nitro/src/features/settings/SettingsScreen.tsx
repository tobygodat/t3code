import { useNavigation } from "@react-navigation/core";
import { useGT } from "gt-react-native";
import { ScrollView, ScrollViewContent } from "nitro-ui-renderer";
import { useRemoteConnections } from "../../../../mobile/src/state/use-remote-environment-registry";
import { useTheme } from "../../theme/ThemeProvider";
import { GroupedRow, GroupedSection } from "../../ui/GroupedList";

export function SettingsScreen() {
  const gt = useGT();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { connectedEnvironmentCount } = useRemoteConnections();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ background: colors["--color-screen"] }}
    >
      <ScrollViewContent layout={{ padding: 16, gap: 24 }}>
        <GroupedSection>
          <GroupedRow
            title={gt("Environments")}
            trailing={String(connectedEnvironmentCount)}
            onPress={() => navigation.navigate("Environments")}
          />
        </GroupedSection>
      </ScrollViewContent>
    </ScrollView>
  );
}

import { useNavigation } from "@react-navigation/core";
import { useGT } from "gt-react-native";
import { ScrollView, ScrollViewContent, TextInput, View } from "nitro-ui-renderer";
import { useState } from "react";
import {
  buildPairingUrl,
  parsePairingUrl,
} from "../../../../mobile/src/features/connection/pairing";
import { useRemoteConnections } from "../../../../mobile/src/state/use-remote-environment-registry";
import { AppText } from "../../theme/AppText";
import { useTheme } from "../../theme/ThemeProvider";
import { GroupedRow, GroupedSection } from "../../ui/GroupedList";

function Field(props: {
  readonly label: string;
  readonly placeholder: string;
  readonly defaultValue: string;
  readonly onChange: (value: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View layout={{ gap: 6 }}>
      <View layout={{ paddingHorizontal: 16 }}>
        <AppText variant="label" tone="foreground-muted">
          {props.label}
        </AppText>
      </View>
      <TextInput
        placeholder={props.placeholder}
        defaultValue={props.defaultValue}
        onTextChanged={(change) => props.onChange(change.text)}
        style={{ background: colors["--color-input"], cornerRadius: 12, cornerCurve: "continuous" }}
        layout={{ paddingHorizontal: 16, paddingVertical: 12, minHeight: 48 }}
      />
    </View>
  );
}

/** Pairs a machine on the local network or tailnet from its address and pairing code. */
export function ConnectEnvironmentScreen() {
  const gt = useGT();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { connectionPairingUrl, onChangeConnectionPairingUrl, onConnectPress } =
    useRemoteConnections();
  const [initial] = useState(() => parsePairingUrl(connectionPairingUrl));
  const [host, setHost] = useState(initial.host);
  const [code, setCode] = useState(initial.code);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const pairingUrl = buildPairingUrl(host, code);
    setError(null);
    setSubmitting(true);
    onChangeConnectionPairingUrl(pairingUrl);
    const outcome = await onConnectPress(pairingUrl);
    setSubmitting(false);
    setError(outcome.error);
    if (outcome.ok) navigation.goBack();
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ background: colors["--color-screen"] }}
    >
      <ScrollViewContent layout={{ padding: 16, gap: 20 }}>
        <Field
          label={gt("Address")}
          placeholder="192.168.1.100:3773"
          defaultValue={initial.host}
          onChange={(value) => {
            setHost(value);
            setError(null);
          }}
        />
        <Field
          label={gt("Code", { $context: "pairing code field" })}
          placeholder={gt("Pairing code")}
          defaultValue={initial.code}
          onChange={(value) => {
            setCode(value);
            setError(null);
          }}
        />
        <View layout={{ paddingHorizontal: 16 }}>
          <AppText variant="label" tone="foreground-secondary">
            {error ??
              gt(
                "For machines on your local network or tailnet. The machine keeps its own provider credentials.",
              )}
          </AppText>
        </View>
        <GroupedSection>
          <GroupedRow
            title={gt("Connect")}
            {...(submitting || host.trim().length === 0 ? {} : { onPress: () => void submit() })}
          />
        </GroupedSection>
      </ScrollViewContent>
    </ScrollView>
  );
}

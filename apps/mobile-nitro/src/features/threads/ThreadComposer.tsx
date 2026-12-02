import {
  AuthOrchestrationOperateScope,
  CommandId,
  DEFAULT_PROVIDER_INTERACTION_MODE,
  MessageId,
  type EnvironmentId,
  type RuntimeMode,
  type ThreadId,
} from "@t3tools/contracts";
import { useGT } from "gt-react-native";
import {
  TextInput,
  type TextInputRef,
  useKeyboardInset,
  useSafeAreaInsets,
  View,
} from "nitro-ui-renderer";
import { useRef, useState } from "react";
import { makeQueuedMessageMetadata } from "../../../../mobile/src/lib/commandMetadata";
import { useEnvironmentScopeDenied } from "../../../../mobile/src/state/session";
import { enqueueThreadOutboxMessage } from "../../../../mobile/src/state/thread-outbox";
import { AppText } from "../../theme/AppText";
import { useTheme } from "../../theme/ThemeProvider";
import { Pressable } from "../../ui/Pressable";

/** A plain-text message box. Attachments, drafts and turn controls arrive later. */
export function ThreadComposer(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly runtimeMode: RuntimeMode;
  readonly onSend: (messageId: MessageId) => void;
}) {
  const gt = useGT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();
  const input = useRef<TextInputRef>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const denied = useEnvironmentScopeDenied(props.environmentId, AuthOrchestrationOperateScope);
  const message = text.trim();
  const canSend = message !== "" && !denied;

  const send = () => {
    if (!canSend) return;
    const metadata = makeQueuedMessageMetadata();
    input.current?.setText("");
    setText("");
    setError(null);
    const messageId = MessageId.make(metadata.messageId);
    props.onSend(messageId);
    // The outbox delivers it when the environment is connected, also after a restart.
    enqueueThreadOutboxMessage({
      environmentId: props.environmentId,
      threadId: props.threadId,
      messageId,
      commandId: CommandId.make(metadata.commandId),
      text: message,
      attachments: [],
      runtimeMode: props.runtimeMode,
      interactionMode: DEFAULT_PROVIDER_INTERACTION_MODE,
      createdAt: metadata.createdAt,
    }).catch(() => {
      input.current?.setText(message);
      setText(message);
      setError(gt("Failed to save the queued message."));
    });
  };

  return (
    <View
      style={{ background: colors["--color-screen"] }}
      layout={{
        paddingHorizontal: 12,
        paddingTop: 6,
        paddingBottom: insets.bottom + keyboardInset + 8,
        gap: 4,
      }}
    >
      {error === null ? null : (
        <AppText variant="label" color={colors["--color-danger-foreground"]}>
          {error}
        </AppText>
      )}
      <View
        style={{ background: colors["--color-input"], cornerRadius: 20, cornerCurve: "continuous" }}
        layout={{ flexDirection: "row", alignItems: "flex-end", paddingLeft: 14, paddingRight: 4 }}
      >
        <TextInput
          ref={input}
          multiline
          placeholder={denied ? gt("You can read this thread but not send to it.") : gt("Message")}
          onTextChanged={(change) => setText(change.text)}
          layout={{ flex: 1, paddingVertical: 10, minHeight: 40, maxHeight: 160 }}
        />
        <Pressable
          onPress={send}
          disabled={!canSend}
          style={{
            background: canSend ? colors["--color-primary"] : colors["--color-input"],
            cornerRadius: 16,
          }}
          layout={{
            marginVertical: 4,
            paddingHorizontal: 12,
            height: 32,
            justifyContent: "center",
          }}
        >
          <AppText
            variant="label"
            color={
              canSend ? colors["--color-primary-foreground"] : colors["--color-foreground-muted"]
            }
          >
            {gt("Send")}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

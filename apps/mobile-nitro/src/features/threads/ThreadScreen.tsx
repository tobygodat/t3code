import { useNavigation, useRoute, type RouteProp } from "@react-navigation/core";
import { EnvironmentId, ThreadId } from "@t3tools/contracts";
import * as Option from "effect/Option";
import { useGT, useLocale, useMessages } from "gt-react-native";
import {
  createListDataSource,
  List,
  type ListItem,
  useSafeAreaInsets,
  View,
} from "nitro-ui-renderer";
import { useEffect, useState } from "react";
import {
  buildThreadFeed,
  createThreadFeedCache,
  type ThreadFeedEntry,
} from "../../../../mobile/src/lib/threadActivity";
import { useEnvironmentThread } from "../../../../mobile/src/state/threads";
import { AppText } from "../../theme/AppText";
import { ThreadComposer } from "./ThreadComposer";
import { useTheme } from "../../theme/ThemeProvider";

type Row = Extract<
  ThreadFeedEntry,
  { readonly type: "message" | "sent-message" | "activity-group" }
>;
type RowTypes = { readonly [Type in Row["type"]]: Extract<Row, { readonly type: Type }> };

function toListItem(row: Row): ListItem<RowTypes> {
  return { type: row.type, key: row.id, data: row } as ListItem<RowTypes>;
}

function isShownRow(entry: ThreadFeedEntry): entry is Row {
  if (entry.type === "message") return entry.message.text.trim() !== "";
  return entry.type === "sent-message" || entry.type === "activity-group";
}

// The feed cache hands back the same entry objects for unchanged rows.
const sameEntry = (a: ListItem<RowTypes>, b: ListItem<RowTypes>) => a.data === b.data;

function MessageRow(props: { readonly entry: RowTypes["message"] }) {
  const { colors } = useTheme();
  const { message } = props.entry;
  if (message.role !== "user") {
    return (
      <View layout={{ paddingHorizontal: 20, paddingVertical: 6 }}>
        <AppText>{message.text}</AppText>
      </View>
    );
  }
  return (
    <View layout={{ paddingHorizontal: 20, paddingVertical: 6, alignItems: "flex-end" }}>
      <View
        style={{
          background: colors["--color-user-bubble"],
          cornerRadius: 18,
          cornerCurve: "continuous",
        }}
        layout={{ maxWidth: "88%", paddingHorizontal: 14, paddingVertical: 10 }}
      >
        <AppText color={colors["--color-user-bubble-foreground"]}>{message.text}</AppText>
      </View>
    </View>
  );
}

function ActivityRow(props: { readonly entry: RowTypes["activity-group"] }) {
  return (
    <View layout={{ paddingHorizontal: 20, paddingVertical: 4, gap: 4 }}>
      {props.entry.activities.map((activity) => (
        <AppText key={activity.id} variant="label" tone="foreground-muted" numberOfLines={1}>
          {activity.summary}
        </AppText>
      ))}
    </View>
  );
}

const RENDERERS = {
  message: ({ item }: { readonly item: ListItem<RowTypes, "message"> }) => (
    <MessageRow entry={item.data} />
  ),
  "sent-message": ({ item }: { readonly item: ListItem<RowTypes, "sent-message"> }) => (
    <View layout={{ paddingHorizontal: 20, paddingVertical: 6 }}>
      <AppText>{item.data.text}</AppText>
    </View>
  ),
  "activity-group": ({ item }: { readonly item: ListItem<RowTypes, "activity-group"> }) => (
    <ActivityRow entry={item.data} />
  ),
};

type Anchor = Pick<ListItem<RowTypes>, "type" | "key"> & { readonly alignment: number };

/** One thread's conversation. Markdown and work-log folding come later. */
export function ThreadScreen() {
  const gt = useGT();
  const t = useMessages();
  const locale = useLocale();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<Pick<ReactNavigation.RootParamList, "Thread">, "Thread">>();
  const environmentId = EnvironmentId.make(params.environmentId);
  const threadId = ThreadId.make(params.threadId);
  const state = useEnvironmentThread(environmentId, threadId);
  const projection = Option.getOrNull(state.data);
  const [feedCache] = useState(createThreadFeedCache);
  const rows =
    projection === null
      ? []
      : buildThreadFeed(projection.visibleTurnItems, {
          attempts: projection.attempts,
          nodes: projection.nodes,
          cache: feedCache,
          resolve: t,
          locale,
        }).filter(isShownRow);

  const title = projection?.thread.title;
  useEffect(() => {
    if (title !== undefined) navigation.setOptions({ title });
  }, [navigation, title]);

  const [dataSource] = useState(() =>
    createListDataSource<RowTypes>({
      isContentEqualByType: {
        message: sameEntry,
        "sent-message": sameEntry,
        "activity-group": sameEntry,
      },
    }),
  );
  // The native list owns its rows; each new feed replaces them in one snapshot.
  useEffect(() => {
    dataSource.replaceData(rows.map(toListItem), false);
  }, [dataSource, rows]);

  // Opens at the newest row; later rows don't pull a reader back down. The cached projection
  // can trail the server, so the opening anchor follows the newest row until the thread is live.
  // A sent message moves to the top so the reply streams in below it.
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [followNewest, setFollowNewest] = useState(true);
  const last = rows.at(-1);
  if (followNewest && last !== undefined) {
    if (anchor?.key !== last.id) setAnchor({ type: last.type, key: last.id, alignment: 1 });
    else if (state.status === "live") setFollowNewest(false);
  }
  const deleted = state.status === "deleted";
  return (
    <View style={{ background: colors["--color-screen"] }} layout={{ flex: 1 }}>
      {rows.length === 0 ? (
        <View layout={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
          <AppText tone="foreground-muted">
            {deleted
              ? gt("This thread was deleted.")
              : projection === null
                ? gt("Opening thread…")
                : gt("Nothing in this thread yet.")}
          </AppText>
        </View>
      ) : (
        <List
          dataSource={dataSource}
          estimatedItemSize={60}
          // The composer sits below the list and keeps clear of the tab bar itself.
          contentPadding={{ ...insets, top: insets.top + 8, bottom: 8 }}
          {...(anchor === null ? {} : { anchorItem: anchor })}
          layout={{ flex: 1 }}
          renderers={RENDERERS}
        />
      )}
      {projection === null || deleted ? null : (
        <ThreadComposer
          environmentId={environmentId}
          threadId={threadId}
          runtimeMode={projection.thread.runtimeMode}
          onSend={(messageId) => {
            setFollowNewest(false);
            setAnchor({ type: "message", key: messageId, alignment: 0 });
          }}
        />
      )}
    </View>
  );
}

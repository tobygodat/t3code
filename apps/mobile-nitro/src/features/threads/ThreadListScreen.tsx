import { useAtomValue } from "@effect/atom-react";
import { useNavigation } from "@react-navigation/core";
import { msg, useGT, useMessages } from "gt-react-native";
import { createListDataSource, List, type ListItem, useSafeAreaInsets } from "nitro-ui-renderer";
import { useEffect, useState } from "react";
import {
  resolveThreadListV2RowStatus,
  THREAD_LIST_V2_SETTLED_INITIAL_COUNT,
  THREAD_LIST_V2_SETTLED_PAGE_COUNT,
  threadListV2ListItemsAreEqual,
  type ThreadListV2ListItem,
  type ThreadListV2Status,
} from "../../../../mobile/src/features/threads/threadListV2";
import { useThreadListNow } from "../../../../mobile/src/features/threads/use-thread-list-now";
import { useThreadListV2ShelfPreferences } from "../../../../mobile/src/features/threads/use-thread-list-v2-shelf-preferences";
import { useThreadListV2 } from "../../../../mobile/src/features/threads/useThreadListV2";
import { threadListEnvironmentsAtom } from "../../../../mobile/src/state/presentation";
import { usePendingThreadOrder } from "../../../../mobile/src/state/thread-order";
import {
  startOpeningEnvironmentThread,
  steadyNavigationThreadShellsAtom,
} from "../../../../mobile/src/state/threads";
import { usePendingNewTasks } from "../../../../mobile/src/state/use-pending-new-tasks";
import { useQueuedThreadKeys } from "../../../../mobile/src/state/use-thread-outbox";
import { useTheme } from "../../theme/ThemeProvider";
import { GroupedRow } from "../../ui/GroupedList";

// The same msg() text as apps/mobile's thread row, so translations carry over.
const STATUS_LABELS: Partial<Record<ThreadListV2Status, string>> = {
  connecting: msg("Connecting", { $context: "connection status" }),
  reconnecting: msg("Reconnecting", { $context: "connection status" }),
  offline: msg("Offline", { $context: "connection status" }),
  approval: msg("Approval", { $context: "thread status, waiting for approval" }),
  input: msg("Input", { $context: "thread status, waiting for user input" }),
  request: msg("Request", { $context: "thread status, a guest request is waiting" }),
  working: msg("Working", { $context: "thread status" }),
  failed: msg("Failed", { $context: "thread status" }),
  limited: msg("Limited", { $context: "thread status, usage limit reached" }),
};

const NO_SEARCH_MATCHES: ReadonlyMap<string, unknown> = new Map();

type Row =
  | ThreadListV2ListItem
  | { readonly type: "show-more"; readonly key: "show-more"; readonly hiddenCount: number };
type RowTypes = { readonly [Type in Row["type"]]: Extract<Row, { readonly type: Type }> };

function toListItem(row: Row): ListItem<RowTypes> {
  return { type: row.type, key: row.key, data: row } as ListItem<RowTypes>;
}

const sameRow = (a: ListItem<RowTypes>, b: ListItem<RowTypes>) =>
  a.type === "show-more" || b.type === "show-more"
    ? a.data === b.data
    : threadListV2ListItemsAreEqual(a.data as ThreadListV2ListItem, b.data as ThreadListV2ListItem);

/** The thread inbox across every connected environment, sectioned like apps/mobile's home list. */
export function ThreadListScreen() {
  const gt = useGT();
  const t = useMessages();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const threads = useAtomValue(steadyNavigationThreadShellsAtom);
  const pendingTasks = usePendingNewTasks();
  const queuedThreadKeys = useQueuedThreadKeys();
  const pendingOrder = usePendingThreadOrder();
  const now = useThreadListNow(threads);
  const environments = useAtomValue(threadListEnvironmentsAtom);
  const shelves = useThreadListV2ShelfPreferences();
  const [settledLimit, setSettledLimit] = useState(THREAD_LIST_V2_SETTLED_INITIAL_COUNT);
  const { layout, items } = useThreadListV2({
    threads,
    pendingTasks,
    environmentId: null,
    projectRefs: null,
    searchQuery: "",
    searchMatches: NO_SEARCH_MATCHES,
    settlementEnvironmentIds: environments.settlementEnvironmentIds,
    snoozeEnvironmentIds: environments.snoozeEnvironmentIds,
    pinReorderEnvironmentIds: environments.pinReorderEnvironmentIds,
    activeReorderEnvironmentIds: environments.activeReorderEnvironmentIds,
    queuedThreadKeys,
    settledLimit,
    now,
    pendingOrder,
    shelfPreferencesLoaded: shelves.loaded,
    workingShelfEnabled: shelves.workingShelfEnabled,
    workingShelfExpanded: shelves.workingShelfExpanded,
    snoozedShelfExpanded: shelves.snoozedShelfExpanded,
    settledShelfExpanded: shelves.settledShelfExpanded,
    selectedThreadKey: null,
  });

  const [dataSource] = useState(() =>
    createListDataSource<RowTypes>({
      isContentEqualByType: {
        "v2-thread": sameRow,
        "v2-pending": sameRow,
        "v2-working-shelf": sameRow,
        "v2-snoozed-shelf": sameRow,
        "v2-settled-shelf": sameRow,
      },
    }),
  );
  const rows: ReadonlyArray<Row> =
    layout.hiddenSettledCount > 0
      ? [...items, { type: "show-more", key: "show-more", hiddenCount: layout.hiddenSettledCount }]
      : items;
  // The native list owns its rows; each new list of items replaces them in one snapshot.
  useEffect(() => {
    dataSource.replaceData(rows.map(toListItem), true);
  }, [dataSource, rows]);

  return (
    <List
      dataSource={dataSource}
      estimatedItemSize={64}
      // The native list ignores automatic insets, so rows would start under the navigation and tab bars.
      contentPadding={insets}
      style={{ background: colors["--color-screen"] }}
      renderers={{
        "v2-thread": ({ item }) => {
          const { thread } = item.data.item;
          const status = STATUS_LABELS[resolveThreadListV2RowStatus(thread)];
          return (
            <GroupedRow
              title={thread.title}
              subtitle={t(item.data.snoozeWakeLabelText ?? status) ?? undefined}
              trailing={t(item.data.timeLabel) ?? undefined}
              onPress={() => {
                startOpeningEnvironmentThread(thread.environmentId, thread.id);
                navigation.navigate("Thread", {
                  environmentId: thread.environmentId,
                  threadId: thread.id,
                });
              }}
            />
          );
        },
        "v2-pending": ({ item }) => <GroupedRow title={item.data.pendingTask.title} />,
        "v2-working-shelf": ({ item }) => (
          <GroupedRow
            title={gt("Working", { $context: "thread list section" })}
            trailing={String(item.data.count)}
            onPress={shelves.toggleWorkingShelf}
          />
        ),
        "v2-snoozed-shelf": ({ item }) => (
          <GroupedRow
            title={gt("Snoozed", { $context: "thread list section" })}
            trailing={String(item.data.count)}
            onPress={shelves.toggleSnoozedShelf}
          />
        ),
        "v2-settled-shelf": ({ item }) => (
          <GroupedRow
            title={gt("Settled", { $context: "thread list section" })}
            trailing={String(item.data.count)}
            onPress={shelves.toggleSettledShelf}
          />
        ),
        "show-more": ({ item }) => (
          <GroupedRow
            title={gt(
              "{count, plural, one {Show more ({count} settled hidden)} other {Show more ({count} settled hidden)}}",
              { count: item.data.hiddenCount },
            )}
            onPress={() => setSettledLimit((count) => count + THREAD_LIST_V2_SETTLED_PAGE_COUNT)}
          />
        ),
      }}
    />
  );
}

import { useGT } from "gt-react-native";
import { selectedNavigationTab, visibleNavigationTabs } from "./navigation-tab-order";
import { useWindowDimensions } from "react-native";
import { nativeSidebarColumnWidth } from "../../../lib/layout";
import { useDeviceType } from "../../../native/native-layout-metrics";
import { useNavigationTabOrder, useHiddenNavigationTabs } from "./navigation-tabs";
import { useWorkspaceTabControls, useWorkspaceTabsSelector } from "./WorkspaceTabsContext";
import { useSelectWorkspaceTab } from "./useSelectWorkspaceTab";
import { useFloatingWorkspaceTabs } from "./useSystemWorkspaceTabBar";
import { useAdaptiveWorkspaceLayout } from "../adaptive-workspace-context";
import { CustomWorkspaceTabBar } from "./CustomWorkspaceTabBar.ios";

/**
 * The workspace tab bar wherever it's drawn. A sidebar column hosts it so it slides with the
 * column; over a page the window hosts it at the column's width, so both draw the same bar.
 */
export function WorkspaceTabDock(props: { readonly placement: "column" | "window" }) {
  const gt = useGT();
  const controls = useWorkspaceTabControls()!;
  const selectedTab = useWorkspaceTabsSelector((state) => state.selectedTab) ?? "threads";
  const { layout, startNewTask } = useAdaptiveWorkspaceLayout();
  const deviceType = useDeviceType();
  const { width: windowWidth } = useWindowDimensions();
  const order = useNavigationTabOrder();
  const hidden = useHiddenNavigationTabs();
  const tabs = [...visibleNavigationTabs(order, hidden), "settings" as const];
  const selectTab = useSelectWorkspaceTab();
  const compact = useFloatingWorkspaceTabs();
  // Keep New Chat always reachable on compact floating tabs so tab positions stay fixed across tabs.
  const onCompose = compact ? startNewTask : undefined;
  const width =
    props.placement === "column"
      ? undefined
      : deviceType === "pad" && compact
        ? Math.min(340, windowWidth)
        : layout.usesSplitView
          ? nativeSidebarColumnWidth(layout)
          : windowWidth;

  return (
    <CustomWorkspaceTabBar
      tabs={tabs}
      selectedTab={selectedNavigationTab(order, selectedTab, controls.settingsOpen, hidden)}
      width={width}
      composeLabel={gt("New chat")}
      onCompose={onCompose}
      onSelectTab={(tab) => selectTab(tab)}
    />
  );
}

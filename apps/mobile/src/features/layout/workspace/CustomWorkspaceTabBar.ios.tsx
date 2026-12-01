import { useAtomValue } from "@effect/atom-react";
import { useNavigation } from "@react-navigation/native";
import IconGitPullRequest from "@tabler/icons-react-native/IconGitPullRequest";
import { GlassView } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import { SymbolView as ExpoSymbolView, type SFSymbol } from "expo-symbols";
import { msg, useGT, useMessages } from "gt-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useKeyboardState } from "react-native-keyboard-controller";
import Animated, {
  Easing,
  type DerivedValue,
  runOnJS,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { AppText as Text } from "../../../components/ui/AppText";
import { Menu } from "../../../components/ui/Menu";
import type { MenuProps } from "../../../components/ui/Menu.types";
import { useControlTheme } from "../../../components/ui/useControlTheme";
import { NATIVE_LIQUID_GLASS_SUPPORTED } from "../../../native/native-glass";
import { steadyNavigationThreadShellsAtom } from "../../../state/threads";
import { PullRequestGlyph } from "../../pull-requests/pullRequestGlyphs";
import { openSettings } from "../../settings/settings-navigation";
import { useOpenWorkspaceDetail } from "../useOpenWorkspaceDetail";
import { isSharedSlotTab, type NavigationTab, type SharedSlotTab } from "./navigation-tab-order";
import { WORKSPACE_TAB_LABELS } from "./navigation-tabs";

export type CustomDockTab = NavigationTab | "settings";

const TAB_ROW_HEIGHT = 44;
const LENS_HEIGHT = 40;
const LENS_MAX_WIDTH = 72;
const TAB_SIDE_PADDING = 24;
const BAR_SIDE_MARGIN = 16;
const FADE_OVERHANG = 36;
const COMPOSER_PILL_HEIGHT = 46;
const COMPOSER_PILL_GAP = 10;
const COMPOSER_ACTION_SIZE = 34;
// Far enough to clear the blended dock and the New chat pill when the keyboard hides the dock.
const DOCK_HIDE_OFFSET = TAB_ROW_HEIGHT + COMPOSER_PILL_HEIGHT + COMPOSER_PILL_GAP + 64;

const SPRING_TAP = { damping: 24, stiffness: 360, mass: 0.72 };
const SPRING_RELEASE = { damping: 22, stiffness: 340, mass: 0.72 };
// Spring-following the finger instead of setting it raw gives the lens its fluid, slightly
// trailing glide and keeps velocity continuous when the gesture starts and ends.
const SPRING_FOLLOW = { damping: 30, stiffness: 820, mass: 0.6 };
// A stiff shadow of pillX; the gap between them is a self-decaying velocity signal that
// drives squash/stretch for taps and scrubs alike without sampling timestamps.
const SPRING_LAG = { damping: 30, stiffness: 900, mass: 1 };
const SPRING_LIFT = { damping: 20, stiffness: 380, mass: 0.7 };
const SPRING_COMPOSER = { damping: 24, stiffness: 340, mass: 0.72 };
const SPRING_ICON_RELEASE = { damping: 12, stiffness: 420, mass: 0.6 };

const SETTINGS_TAB_LABEL = msg("Settings");

const SHARED_SLOT_TITLES: Readonly<Record<SharedSlotTab, string>> = {
  pullRequests: msg("Pull requests"),
  issues: msg("Issues", { $context: "screen title, list of issues" }),
};

function createPanGesture() {
  return Gesture.Pan();
}

function rubberband(overshoot: number, dimension: number, constant = 0.24): number {
  "worklet";
  if (dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function clampIndex(x: number, itemWidth: number, count: number): number {
  "worklet";
  return Math.max(0, Math.min(count - 1, Math.round(x / itemWidth)));
}

type DockMenuAction = MenuProps["actions"][number];

function renderTabGlyph(tab: CustomDockTab, active: boolean, tintColor: string) {
  if (tab === "pullRequests") {
    return <IconGitPullRequest size={19} color={tintColor} strokeWidth={active ? 1.85 : 1.45} />;
  }
  if (tab === "settings") {
    return (
      <ExpoSymbolView
        name="gearshape"
        size={19.5}
        tintColor={tintColor}
        type="monochrome"
        weight={active ? "medium" : "light"}
      />
    );
  }
  const sfName: SFSymbol =
    tab === "threads"
      ? active
        ? "bubble.fill"
        : "bubble"
      : tab === "issues"
        ? active
          ? "circle.inset.filled"
          : "circle.circle"
        : tab === "usage"
          ? active
            ? "chart.bar.fill"
            : "chart.bar"
          : active
            ? "bolt.fill"
            : "bolt";
  return (
    <ExpoSymbolView
      name={sfName}
      size={19}
      tintColor={tintColor}
      type="monochrome"
      weight={active ? "medium" : "light"}
    />
  );
}

function TabIconButton(props: {
  readonly tab: CustomDockTab;
  readonly index: number;
  readonly label: string;
  readonly selected: boolean;
  readonly activeColor: string;
  readonly inactiveColor: string;
  readonly badgeColor?: string;
  readonly reducedMotion: boolean;
  readonly pillX: SharedValue<number>;
  readonly slotWidth: SharedValue<number>;
  readonly lift: SharedValue<number>;
  readonly menuActions?: readonly DockMenuAction[];
  readonly onMenuAction?: (id: string) => void;
  readonly onPress: () => void;
}) {
  const { index, selected, pillX, slotWidth, lift, reducedMotion } = props;
  const pressScale = useSharedValue(1);

  // How much of the lens sits over this tab, read straight from the UI-thread lens position.
  const coverage = useDerivedValue(() => {
    const width = slotWidth.value;
    if (width <= 0) return selected ? 1 : 0;
    const linear = Math.max(0, Math.min(1, 1 - Math.abs(pillX.value / width - index)));
    return linear * linear * (3 - 2 * linear);
  });

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value * (1 + coverage.value * lift.value * 0.14) }],
  }));
  const activeLayerStyle = useAnimatedStyle(() => ({ opacity: coverage.value }));
  const inactiveLayerStyle = useAnimatedStyle(() => ({ opacity: 1 - coverage.value }));

  const handlePressIn = useCallback(() => {
    if (reducedMotion) return;
    pressScale.set(withTiming(0.86, { duration: 90, easing: Easing.out(Easing.cubic) }));
  }, [pressScale, reducedMotion]);

  const handlePressOut = useCallback(() => {
    if (reducedMotion) return;
    pressScale.set(withSpring(1, SPRING_ICON_RELEASE));
  }, [pressScale, reducedMotion]);

  const button = (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabPressable}
    >
      <Animated.View style={[styles.iconWrap, iconStyle]}>
        <Animated.View style={[styles.iconLayer, inactiveLayerStyle]}>
          {renderTabGlyph(props.tab, false, props.inactiveColor)}
        </Animated.View>
        <Animated.View style={[styles.iconLayer, activeLayerStyle]}>
          {renderTabGlyph(props.tab, true, props.activeColor)}
        </Animated.View>
        {props.badgeColor ? (
          <View style={[styles.statusDot, { backgroundColor: props.badgeColor }]} />
        ) : null}
      </Animated.View>
    </Pressable>
  );

  if (!props.menuActions?.length || !props.onMenuAction) {
    return <View style={styles.tabSlot}>{button}</View>;
  }

  return (
    <View style={styles.tabSlot}>
      <Menu
        shouldOpenOnLongPress
        actions={[...props.menuActions]}
        onPressAction={({ nativeEvent }) => props.onMenuAction?.(nativeEvent.event)}
        style={styles.menuFill}
      >
        {button}
      </Menu>
    </View>
  );
}

function ComposerPromptPill(props: {
  readonly visible: boolean;
  readonly visibility: DerivedValue<number>;
  readonly label: string;
  readonly fallbackBackgroundColor: string;
  readonly fallbackBorderColor: string;
  readonly textColor: string;
  readonly iconColor: string;
  readonly actionBackgroundColor: string;
  readonly actionForegroundColor: string;
  readonly isDark: boolean;
  readonly reducedMotion: boolean;
  readonly onPress?: () => void;
}) {
  const { onPress, visibility, reducedMotion } = props;
  const pressScale = useSharedValue(1);

  // Glass must never fade through opacity (UIKit drops the effect), so the glass only moves
  // and scales here; its material appears through glassEffectStyle's native animation.
  const shellStyle = useAnimatedStyle(() => {
    const v = visibility.value;
    return {
      transform: [{ translateY: (1 - v) * 14 }, { scale: (0.94 + 0.06 * v) * pressScale.value }],
      ...(NATIVE_LIQUID_GLASS_SUPPORTED ? null : { opacity: Math.max(0, Math.min(1, v)) }),
    };
  });
  const contentStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, visibility.value)),
  }));

  const handlePressIn = useCallback(() => {
    if (reducedMotion || NATIVE_LIQUID_GLASS_SUPPORTED) return;
    pressScale.set(withTiming(0.97, { duration: 90, easing: Easing.out(Easing.cubic) }));
  }, [pressScale, reducedMotion]);

  const handlePressOut = useCallback(() => {
    if (reducedMotion || NATIVE_LIQUID_GLASS_SUPPORTED) return;
    pressScale.set(withSpring(1, SPRING_ICON_RELEASE));
  }, [pressScale, reducedMotion]);

  const handlePress = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  }, [onPress]);

  const pillContent = (
    <Animated.View style={[styles.composerContent, contentStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={props.label}
        accessibilityElementsHidden={!props.visible}
        importantForAccessibility={props.visible ? "auto" : "no-hide-descendants"}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={styles.composerPressable}
      >
        <ExpoSymbolView
          name="plus"
          size={19}
          tintColor={props.iconColor}
          type="monochrome"
          weight="regular"
        />
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[styles.composerPillText, { color: props.textColor }]}
        >
          {props.label}
        </Text>
        <View
          style={[styles.composerActionCircle, { backgroundColor: props.actionBackgroundColor }]}
        >
          <ExpoSymbolView
            name="square.and.pencil"
            size={15}
            tintColor={props.actionForegroundColor}
            type="monochrome"
            weight="medium"
            style={styles.composerActionGlyph}
          />
        </View>
      </Pressable>
    </Animated.View>
  );

  return (
    <View pointerEvents={props.visible ? "box-none" : "none"} style={styles.composerOuter}>
      <Animated.View style={shellStyle}>
        {NATIVE_LIQUID_GLASS_SUPPORTED ? (
          <GlassView
            glassEffectStyle={{ style: props.visible ? "regular" : "none", animate: true }}
            isInteractive
            colorScheme={props.isDark ? "dark" : "light"}
            style={styles.composerSurface}
          >
            {pillContent}
          </GlassView>
        ) : (
          <View
            style={[
              styles.composerSurface,
              styles.fallbackShadow,
              {
                backgroundColor: props.fallbackBackgroundColor,
                borderColor: props.fallbackBorderColor,
                borderWidth: StyleSheet.hairlineWidth,
                shadowOpacity: props.isDark ? 0.28 : 0.08,
              },
            ]}
          >
            {pillContent}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

function BottomBlendScrim(props: { readonly color: string }) {
  return (
    <View pointerEvents="none" style={styles.blendScrim}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="t3TabBlend" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={props.color} stopOpacity="0" />
            <Stop offset="0.32" stopColor={props.color} stopOpacity="0.45" />
            <Stop offset="0.62" stopColor={props.color} stopOpacity="0.88" />
            <Stop offset="0.82" stopColor={props.color} stopOpacity="0.98" />
            <Stop offset="1" stopColor={props.color} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#t3TabBlend)" />
      </Svg>
    </View>
  );
}

export function CustomWorkspaceTabBar(props: {
  readonly tabs: readonly CustomDockTab[];
  readonly selectedTab: CustomDockTab;
  readonly width?: number;
  readonly composeLabel?: string;
  readonly onCompose?: () => void;
  readonly onSelectTab: (tab: CustomDockTab) => void;
}) {
  const gt = useGT();
  const messages = useMessages();
  const navigation = useNavigation();
  const openDetail = useOpenWorkspaceDetail();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardState((keyboard) => keyboard.height);
  const reducedMotion = useReducedMotion() === true;
  const { colors, colorScheme } = useControlTheme();
  const isDark = colorScheme === "dark";

  const { tabs, selectedTab, onSelectTab, onCompose, composeLabel } = props;
  const threadShells = useAtomValue(steadyNavigationThreadShellsAtom);

  const recentThreads = useMemo(() => {
    const active = threadShells
      .filter((t) => t.archivedAt === null)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
    return active.slice(0, 5);
  }, [threadShells]);

  const chatsBadgeColor = useMemo(() => {
    if (selectedTab === "threads") return undefined;
    let hasAttention = false;
    let hasRunning = false;
    for (const thread of threadShells) {
      if (thread.archivedAt !== null) continue;
      if (thread.hasPendingApprovals || thread.hasPendingUserInput) {
        hasAttention = true;
        break;
      }
      if (thread.latestRun?.status === "running" || thread.remoteWorking) {
        hasRunning = true;
      }
    }
    if (hasAttention) return "#f59e0b";
    if (hasRunning) return colors["--color-primary"] ?? "#3b82f6";
    return undefined;
  }, [selectedTab, threadShells, colors]);

  const activeIndex = Math.max(0, tabs.indexOf(selectedTab));
  const tabCount = Math.max(1, tabs.length);
  const composerIndex = onCompose ? tabs.indexOf("threads") : -1;

  const [trackWidth, setTrackWidth] = useState(0);
  const slotWidth = trackWidth > 0 ? trackWidth / tabCount : 0;
  const lensWidth = slotWidth > 0 ? Math.min(LENS_MAX_WIDTH, slotWidth - 2) : 0;
  const lensInsetX = slotWidth > 0 ? (slotWidth - lensWidth) / 2 : 0;

  const pillX = useSharedValue(0);
  const lagX = useSharedValue(0);
  const lift = useSharedValue(0);
  const slotWidthSV = useSharedValue(0);
  const tabCountSV = useSharedValue(tabCount);
  // Index the lens is heading to; -1 while a scrub owns the lens.
  const pillTarget = useSharedValue(-1);
  // Selection as the UI thread sees it, updated on tap/release before React re-renders.
  const selectedIndexSV = useSharedValue(activeIndex);
  const lastCrossedIndex = useSharedValue(activeIndex);
  const lastSlotWidth = useRef(0);

  useAnimatedReaction(
    () => pillX.value,
    (x, previous) => {
      if (previous === null || reducedMotion) {
        lagX.set(x);
        return;
      }
      lagX.set(withSpring(x, SPRING_LAG));
    },
    [reducedMotion],
  );

  const composerVisibility = useDerivedValue<number>(() => {
    const target = composerIndex >= 0 && selectedIndexSV.value === composerIndex ? 1 : 0;
    return reducedMotion ? target : withSpring(target, SPRING_COMPOSER);
  });

  const dockHidden = useDerivedValue(() => {
    const target = keyboardHeight > 0 ? 1 : 0;
    return reducedMotion
      ? target
      : withTiming(target, { duration: 200, easing: Easing.out(Easing.cubic) });
  });

  const animatePillToIndex = useCallback(
    (index: number) => {
      if (slotWidth <= 0) return;
      pillTarget.set(index);
      selectedIndexSV.set(index);
      lastCrossedIndex.set(index);
      const targetX = index * slotWidth;
      pillX.set(reducedMotion ? targetX : withSpring(targetX, SPRING_TAP));
    },
    [slotWidth, reducedMotion, pillTarget, selectedIndexSV, lastCrossedIndex, pillX],
  );

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- mirrors React selection and measured layout into UI-thread shared values; taps and scrubs already moved the lens, so this only catches external selection changes and layout resizes
  useEffect(() => {
    tabCountSV.set(tabCount);
    slotWidthSV.set(slotWidth);
    if (slotWidth <= 0) return;
    const slotChanged = Math.abs(lastSlotWidth.current - slotWidth) > 0.5;
    lastSlotWidth.current = slotWidth;
    if (slotChanged) {
      const targetX = activeIndex * slotWidth;
      pillX.set(targetX);
      lagX.set(targetX);
      pillTarget.set(activeIndex);
      selectedIndexSV.set(activeIndex);
      lastCrossedIndex.set(activeIndex);
      return;
    }
    if (pillTarget.get() === activeIndex) return;
    animatePillToIndex(activeIndex);
  }, [
    activeIndex,
    slotWidth,
    tabCount,
    animatePillToIndex,
    tabCountSV,
    slotWidthSV,
    pillX,
    lagX,
    pillTarget,
    selectedIndexSV,
    lastCrossedIndex,
  ]);

  const handleTrackLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextWidth = event.nativeEvent.layout.width;
      if (Math.abs(nextWidth - trackWidth) > 0.5) {
        setTrackWidth(nextWidth);
      }
    },
    [trackWidth],
  );

  const triggerSelectionHaptic = useCallback(() => {
    void Haptics.selectionAsync();
  }, []);

  const commitTabAtIndex = useCallback(
    (index: number) => {
      const nextTab = tabs[index];
      if (nextTab && nextTab !== selectedTab) {
        onSelectTab(nextTab);
      }
    },
    [tabs, selectedTab, onSelectTab],
  );

  const panGesture = useMemo(
    () =>
      createPanGesture()
        .activeOffsetX([-8, 8])
        .failOffsetY([-14, 14])
        .onStart((event) => {
          "worklet";
          const itemWidth = slotWidthSV.value;
          const count = tabCountSV.value;
          if (itemWidth <= 0 || count <= 1) return;
          pillTarget.set(-1);
          if (!reducedMotion) lift.set(withSpring(1, SPRING_LIFT));
          const maxX = (count - 1) * itemWidth;
          const targetX = Math.max(0, Math.min(maxX, event.x - itemWidth / 2));
          pillX.set(reducedMotion ? targetX : withSpring(targetX, SPRING_FOLLOW));
          const idx = clampIndex(targetX, itemWidth, count);
          if (idx !== lastCrossedIndex.value) {
            lastCrossedIndex.set(idx);
            runOnJS(triggerSelectionHaptic)();
          }
        })
        .onUpdate((event) => {
          "worklet";
          const itemWidth = slotWidthSV.value;
          const count = tabCountSV.value;
          if (itemWidth <= 0 || count <= 1) return;
          const maxX = (count - 1) * itemWidth;
          const rawX = event.x - itemWidth / 2;
          let nextX = rawX;
          if (rawX < 0) {
            nextX = rubberband(rawX, itemWidth);
          } else if (rawX > maxX) {
            nextX = maxX + rubberband(rawX - maxX, itemWidth);
          }
          pillX.set(reducedMotion ? nextX : withSpring(nextX, SPRING_FOLLOW));
          const idx = clampIndex(nextX, itemWidth, count);
          if (idx !== lastCrossedIndex.value) {
            lastCrossedIndex.set(idx);
            runOnJS(triggerSelectionHaptic)();
          }
        })
        .onEnd((event, success) => {
          "worklet";
          const itemWidth = slotWidthSV.value;
          const count = tabCountSV.value;
          lift.set(reducedMotion ? 0 : withSpring(0, SPRING_LIFT));
          if (itemWidth <= 0 || count <= 1) return;
          const maxX = (count - 1) * itemWidth;
          let targetIdx = selectedIndexSV.value;
          if (success) {
            const projected = event.x - itemWidth / 2 + event.velocityX * 0.065;
            targetIdx = clampIndex(Math.max(0, Math.min(maxX, projected)), itemWidth, count);
          }
          if (targetIdx !== lastCrossedIndex.value) {
            runOnJS(triggerSelectionHaptic)();
          }
          lastCrossedIndex.set(targetIdx);
          pillTarget.set(targetIdx);
          selectedIndexSV.set(targetIdx);
          const targetX = targetIdx * itemWidth;
          pillX.set(
            reducedMotion
              ? targetX
              : withSpring(targetX, {
                  ...SPRING_RELEASE,
                  velocity: success ? event.velocityX : 0,
                }),
          );
          if (success) runOnJS(commitTabAtIndex)(targetIdx);
        }),
    [
      slotWidthSV,
      tabCountSV,
      pillTarget,
      lift,
      pillX,
      lastCrossedIndex,
      selectedIndexSV,
      reducedMotion,
      triggerSelectionHaptic,
      commitTabAtIndex,
    ],
  );

  const lensStyle = useAnimatedStyle(() => {
    const width = slotWidthSV.value;
    const velocity =
      width > 0 && !reducedMotion
        ? Math.max(-1, Math.min(1, (pillX.value - lagX.value) / width))
        : 0;
    const stretch = Math.abs(velocity);
    const elevate = 1 + lift.value * 0.08;
    return {
      transform: [
        { translateX: pillX.value + lensInsetX },
        { scaleX: elevate * (1 + stretch * 0.2) },
        { scaleY: elevate * (1 - stretch * 0.1) },
      ],
    };
  });

  const dockAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dockHidden.value * DOCK_HIDE_OFFSET }],
  }));

  const menuForTab = useCallback(
    (
      tab: CustomDockTab,
    ): { actions: DockMenuAction[]; onAction: (id: string) => void } | undefined => {
      if (tab === "threads") {
        const actions: DockMenuAction[] = [];
        if (onCompose) {
          actions.push({
            id: "__new_chat__",
            title: composeLabel ?? gt("New chat"),
            image: Platform.select({ ios: "square.and.pencil" }),
          });
        }
        for (const thread of recentThreads) {
          const isAttention = thread.hasPendingApprovals || thread.hasPendingUserInput;
          const isRunning = thread.latestRun?.status === "running" || thread.remoteWorking;
          actions.push({
            id: `thread:${thread.environmentId}:${thread.id}`,
            title: thread.title.trim() || gt("Untitled chat"),
            subtitle: isAttention ? gt("Needs input") : isRunning ? gt("Working…") : undefined,
            image: Platform.select({
              ios: isAttention
                ? "exclamationmark.circle"
                : isRunning
                  ? "circle.dotted.circle"
                  : "text.bubble",
            }),
          });
        }
        if (actions.length === 0) return undefined;
        return {
          actions,
          onAction: (id) => {
            if (id === "__new_chat__") {
              onCompose?.();
              return;
            }
            if (id.startsWith("thread:")) {
              const [, environmentId, ...rest] = id.split(":");
              const threadId = rest.join(":");
              const match = recentThreads.find(
                (t) => t.environmentId === environmentId && t.id === threadId,
              );
              if (match) {
                openDetail({
                  name: "Thread",
                  params: { environmentId: match.environmentId, threadId: match.id },
                });
              }
            }
          },
        };
      }

      if (isSharedSlotTab(tab)) {
        const actions: DockMenuAction[] = (["pullRequests", "issues"] as const).map((slotTab) => ({
          id: slotTab,
          title: messages(SHARED_SLOT_TITLES[slotTab]),
          state: selectedTab === slotTab ? ("on" as const) : ("off" as const),
          image: Platform.select({
            ios: slotTab === "pullRequests" ? PullRequestGlyph.pullRequest : "circle.circle",
          }),
        }));
        return {
          actions,
          onAction: (id) => {
            if (isSharedSlotTab(id)) {
              void Haptics.selectionAsync();
              onSelectTab(id);
            }
          },
        };
      }

      if (tab === "settings") {
        const actions: DockMenuAction[] = [
          {
            id: "SettingsEnvironments",
            title: gt("Environments"),
            image: Platform.select({ ios: "desktopcomputer" }),
          },
          {
            id: "SettingsAppearance",
            title: gt("Appearance"),
            image: Platform.select({ ios: "paintbrush" }),
          },
          {
            id: "SettingsProviderAccounts",
            title: gt("Providers"),
            image: Platform.select({ ios: "cpu" }),
          },
          {
            id: "SettingsUsage",
            title: gt("Usage"),
            image: Platform.select({ ios: "chart.bar.xaxis" }),
          },
        ];
        return {
          actions,
          onAction: (id) => {
            void Haptics.selectionAsync();
            if (
              id === "SettingsEnvironments" ||
              id === "SettingsAppearance" ||
              id === "SettingsProviderAccounts" ||
              id === "SettingsUsage"
            ) {
              openSettings(navigation, id);
            }
          },
        };
      }

      return undefined;
    },
    [
      onCompose,
      composeLabel,
      selectedTab,
      onSelectTab,
      recentThreads,
      gt,
      messages,
      openDetail,
      navigation,
    ],
  );

  const labelForTab = useCallback(
    (tab: CustomDockTab) =>
      tab === "settings" ? messages(SETTINGS_TAB_LABEL) : messages(WORKSPACE_TAB_LABELS[tab]),
    [messages],
  );

  const screenBg = colors["--color-screen"] ?? (isDark ? "#171717" : "#ffffff");
  const activeColor = colors["--color-foreground"] ?? (isDark ? "#f3f3f3" : "#0d0d0d");
  const inactiveColor = isDark ? "rgba(255, 255, 255, 0.56)" : "rgba(0, 0, 0, 0.48)";
  const lensTint = isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.065)";
  const lensFallbackFill = isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.065)";
  const fallbackBorder = isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)";
  const composerFallbackBg = isDark ? "rgba(33, 33, 33, 0.96)" : "rgba(247, 247, 248, 0.96)";
  const composerTextColor = colors["--color-placeholder"] ?? (isDark ? "#9a9aa0" : "#68686e");
  const composerIconColor = colors["--color-foreground"] ?? (isDark ? "#f3f3f3" : "#0d0d0d");
  const composerActionBg = colors["--color-prominent-action"] ?? (isDark ? "#f3f3f3" : "#0d0d0d");
  const composerActionFg =
    colors["--color-prominent-action-foreground"] ?? (isDark ? "#171717" : "#ffffff");

  const bottomPadding = Math.max(insets.bottom - 12, 16);
  const showComposerPill = composerIndex >= 0 && selectedTab === "threads";

  return (
    <Animated.View
      pointerEvents={keyboardHeight > 0 ? "none" : "box-none"}
      style={[
        styles.dockOuter,
        props.width === undefined ? { right: 0 } : { width: props.width },
        dockAnimatedStyle,
      ]}
    >
      <BottomBlendScrim color={screenBg} />

      {onCompose ? (
        <ComposerPromptPill
          visible={showComposerPill}
          visibility={composerVisibility}
          label={composeLabel ?? gt("New chat")}
          fallbackBackgroundColor={composerFallbackBg}
          fallbackBorderColor={fallbackBorder}
          textColor={composerTextColor}
          iconColor={composerIconColor}
          actionBackgroundColor={composerActionBg}
          actionForegroundColor={composerActionFg}
          isDark={isDark}
          reducedMotion={reducedMotion}
          onPress={onCompose}
        />
      ) : null}

      <View pointerEvents="box-none" style={[styles.barOuter, { paddingBottom: bottomPadding }]}>
        <GestureDetector gesture={panGesture}>
          <View onLayout={handleTrackLayout} style={styles.track}>
            {slotWidth > 0 ? (
              <Animated.View
                pointerEvents="none"
                style={[styles.lens, { width: lensWidth }, lensStyle]}
              >
                {NATIVE_LIQUID_GLASS_SUPPORTED ? (
                  <GlassView
                    pointerEvents="none"
                    glassEffectStyle="regular"
                    isInteractive
                    tintColor={lensTint}
                    colorScheme={isDark ? "dark" : "light"}
                    style={styles.lensFill}
                  />
                ) : (
                  <View style={[styles.lensFill, { backgroundColor: lensFallbackFill }]} />
                )}
              </Animated.View>
            ) : null}
            {tabs.map((tab, index) => {
              const menu = menuForTab(tab);
              return (
                <TabIconButton
                  key={tab}
                  tab={tab}
                  index={index}
                  label={labelForTab(tab)}
                  selected={activeIndex === index}
                  activeColor={activeColor}
                  inactiveColor={inactiveColor}
                  badgeColor={tab === "threads" ? chatsBadgeColor : undefined}
                  reducedMotion={reducedMotion}
                  pillX={pillX}
                  slotWidth={slotWidthSV}
                  lift={lift}
                  menuActions={menu?.actions}
                  onMenuAction={menu?.onAction}
                  onPress={() => {
                    if (tab === selectedTab) return;
                    // Start the glide on the UI thread before the screen swap renders.
                    animatePillToIndex(index);
                    void Haptics.selectionAsync();
                    onSelectTab(tab);
                  }}
                />
              );
            })}
          </View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dockOuter: {
    position: "absolute",
    left: 0,
    bottom: 0,
  },
  composerOuter: {
    paddingHorizontal: BAR_SIDE_MARGIN,
    marginBottom: COMPOSER_PILL_GAP,
  },
  composerSurface: {
    height: COMPOSER_PILL_HEIGHT,
    borderRadius: COMPOSER_PILL_HEIGHT / 2,
  },
  composerContent: {
    flex: 1,
  },
  composerPressable: {
    flex: 1,
    paddingLeft: 15,
    paddingRight: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  composerPillText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: -0.2,
  },
  composerActionCircle: {
    width: COMPOSER_ACTION_SIZE,
    height: COMPOSER_ACTION_SIZE,
    borderRadius: COMPOSER_ACTION_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  composerActionGlyph: {
    transform: [{ translateX: 0.5 }, { translateY: -0.5 }],
  },
  fallbackShadow: {
    shadowColor: "#000000",
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  blendScrim: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    top: -FADE_OVERHANG,
  },
  barOuter: {
    paddingTop: 4,
    paddingHorizontal: TAB_SIDE_PADDING,
  },
  track: {
    height: TAB_ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  lens: {
    position: "absolute",
    left: 0,
    top: (TAB_ROW_HEIGHT - LENS_HEIGHT) / 2,
    height: LENS_HEIGHT,
  },
  lensFill: {
    flex: 1,
    borderRadius: LENS_HEIGHT / 2,
  },
  tabSlot: {
    flex: 1,
    height: TAB_ROW_HEIGHT,
  },
  menuFill: {
    width: "100%",
    height: TAB_ROW_HEIGHT,
  },
  tabPressable: {
    width: "100%",
    height: TAB_ROW_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    position: "relative",
    width: 28,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  iconLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  statusDot: {
    position: "absolute",
    top: -1,
    right: -3,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

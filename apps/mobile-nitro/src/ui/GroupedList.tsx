import { View } from "nitro-ui-renderer";
import type { ReactNode } from "react";
import { AppText } from "../theme/AppText";
import { useTheme } from "../theme/ThemeProvider";
import { Pressable } from "./Pressable";

/** A titled card of rows, like a grouped table section. */
export function GroupedSection(props: { readonly title?: string; readonly children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View layout={{ gap: 6 }}>
      {props.title === undefined ? null : (
        <View layout={{ paddingHorizontal: 16 }}>
          <AppText variant="label" tone="foreground-muted">
            {props.title}
          </AppText>
        </View>
      )}
      <View
        style={{
          background: colors["--color-grouped-card"],
          cornerRadius: 12,
          cornerCurve: "continuous",
        }}
        layout={{ overflow: "hidden" }}
      >
        {props.children}
      </View>
    </View>
  );
}

/** One row in a grouped section. Rows with `onPress` are tappable. */
export function GroupedRow(props: {
  readonly title: string;
  readonly subtitle?: string;
  readonly trailing?: string;
  readonly onPress?: () => void;
}) {
  const content = (
    <>
      <View layout={{ flex: 1, gap: 2 }}>
        <AppText numberOfLines={1}>{props.title}</AppText>
        {props.subtitle === undefined ? null : (
          <AppText variant="label" tone="foreground-secondary" numberOfLines={2}>
            {props.subtitle}
          </AppText>
        )}
      </View>
      {props.trailing === undefined ? null : (
        <AppText variant="label" tone="foreground-muted">
          {props.trailing}
        </AppText>
      )}
    </>
  );
  const layout = {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  } as const;
  return props.onPress === undefined ? (
    <View layout={layout}>{content}</View>
  ) : (
    <Pressable layout={layout} onPress={props.onPress}>
      {content}
    </Pressable>
  );
}

import { View } from "react-native";
import type { ReactNode } from "react";

import { AppText as Text } from "./AppText";
import { Button } from "./Button";

export function EmptyState(props: {
  readonly title: string;
  readonly detail: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly action?: ReactNode;
  readonly variant?: "card" | "plain";
}) {
  if (props.variant === "plain") {
    return (
      <View className="items-center px-6 py-8">
        <Text
          textRole="title"
          className="text-center text-[22px] font-t3-semibold tracking-[-0.4px] text-foreground"
        >
          {props.title}
        </Text>
        <Text
          textRole="body"
          className="mt-2 max-w-[280px] text-center font-sans text-[15px] leading-[22px] text-foreground-muted"
        >
          {props.detail}
        </Text>
        {props.action ? (
          <View className="mt-6">{props.action}</View>
        ) : props.actionLabel && props.onAction ? (
          <View className="mt-6">
            <Button tone="contrast" label={props.actionLabel} onPress={props.onAction} />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View className="items-center rounded-[24px] bg-subtle/60 px-6 py-7">
      <Text textRole="headline" className="text-center font-t3-semibold text-foreground">
        {props.title}
      </Text>
      <Text
        textRole="footnote"
        className="mt-1.5 max-w-[260px] text-center font-sans leading-relaxed text-foreground-muted"
      >
        {props.detail}
      </Text>
      {props.action ? (
        <View className="mt-5">{props.action}</View>
      ) : props.actionLabel && props.onAction ? (
        <View className="mt-5">
          <Button tone="contrast" label={props.actionLabel} onPress={props.onAction} />
        </View>
      ) : null}
    </View>
  );
}

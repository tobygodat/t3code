import { TapGestureRecognizer, View, type ViewProps } from "nitro-ui-renderer";
import { useMemo } from "react";

/** A view that calls `onPress` on tap. */
export function Pressable({
  onPress,
  disabled = false,
  ...props
}: Omit<ViewProps, "gestureRecognizers"> & {
  readonly onPress: () => void;
  readonly disabled?: boolean;
}) {
  const recognizers = useMemo(() => {
    if (disabled) return [];
    const tap = new TapGestureRecognizer();
    tap.onTap = onPress;
    return [tap];
  }, [disabled, onPress]);
  return <View {...props} gestureRecognizers={recognizers} />;
}

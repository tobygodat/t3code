import { Text, type TextProps } from "nitro-ui-renderer";
import { MOBILE_TYPOGRAPHY } from "../../../mobile/src/lib/typography";
import { useTheme } from "./ThemeProvider";

type Variant = keyof typeof MOBILE_TYPOGRAPHY;
type Tone = "foreground" | "foreground-secondary" | "foreground-muted";

/** Text in the app's type scale and palette, like apps/mobile's AppText. */
export function AppText({
  variant = "body",
  tone = "foreground",
  ...props
}: TextProps & { readonly variant?: Variant; readonly tone?: Tone }) {
  const { colors } = useTheme();
  return (
    <Text
      fontSize={MOBILE_TYPOGRAPHY[variant].fontSize}
      lineHeight={MOBILE_TYPOGRAPHY[variant].lineHeight}
      color={colors[`--color-${tone}`]}
      {...props}
    />
  );
}

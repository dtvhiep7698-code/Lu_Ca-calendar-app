import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, useWindowDimensions, type StyleProp, type TextInputProps, type TextProps, type TextStyle } from "react-native";
import { getSetting } from "../lib/store";
import { LARGE_TEXT_SCALE, textBoost } from "../lib/textScale";

export const isLargeText = getSetting("textSize") === "large";

export function useFontScale(): number {
  const { fontScale } = useWindowDimensions();
  return isLargeText ? Math.max(fontScale, LARGE_TEXT_SCALE) : fontScale;
}

function useTextStyle(style: StyleProp<TextStyle>, maxScale?: number | null): StyleProp<TextStyle> {
  const { fontScale } = useWindowDimensions();
  if (!isLargeText) return style;
  const { fontSize, lineHeight } = StyleSheet.flatten(style) ?? {};
  const boost = textBoost(fontScale, maxScale ?? undefined);
  return [style, fontSize !== undefined && { fontSize: fontSize * boost }, lineHeight !== undefined && { lineHeight: lineHeight * boost }];
}

export function Text({ style, ...props }: TextProps) {
  const textStyle = useTextStyle(style, props.maxFontSizeMultiplier);
  return <NativeText {...props} style={props.allowFontScaling === false ? style : textStyle} />;
}

export function TextInput({ style, ...props }: TextInputProps) {
  return <NativeTextInput {...props} style={useTextStyle(style)} />;
}

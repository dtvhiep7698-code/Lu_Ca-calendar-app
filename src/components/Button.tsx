import { Pressable, StyleSheet } from "react-native";
import { Text } from "./AppText";
import { COLORS } from "../lib/colors";

type Props = { label: string; onPress: () => void; accessibilityLabel?: string; selected?: boolean; primary?: boolean };

export function Button({ label, onPress, accessibilityLabel, selected, primary }: Props) {
  const isFilled = selected || primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, isFilled && styles.filled, pressed && styles.pressed]}
    >
      <Text style={[styles.label, isFilled && styles.filledLabel, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 48, minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, alignItems: "center", justifyContent: "center" },
  filled: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  pressed: { opacity: 0.6 },
  label: { fontSize: 18, fontWeight: "600", color: COLORS.ink, textAlign: "center" },
  filledLabel: { color: "#fff" },
  selectedLabel: { textDecorationLine: "underline" },
});

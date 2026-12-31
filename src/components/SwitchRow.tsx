import { StyleSheet, Switch, View } from "react-native";
import { Text } from "./AppText";
import { COLORS } from "../lib/colors";

type Props = { label: string; detail?: string; value: boolean; onValueChange: (value: boolean) => void };

export function SwitchRow({ label, detail, value, onValueChange }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
      <Switch accessibilityLabel={detail ? `${label}. ${detail}` : label} value={value} onValueChange={onValueChange} trackColor={{ true: "#D59A95", false: "#A08F78" }} thumbColor={value ? COLORS.accent : COLORS.paper} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  text: { flex: 1 },
  label: { fontSize: 21, fontWeight: "700", color: COLORS.ink },
  detail: { fontSize: 18, color: COLORS.ink },
});

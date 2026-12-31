import { StyleSheet, View } from "react-native";
import { Text } from "./AppText";
import { Button } from "./Button";

type Props<Value> = { title?: string; options: { value: Value; label: string }[]; isSelected: (value: Value) => boolean; onSelect: (value: Value) => void };

export function Choices<Value extends string | number>({ title, options, isSelected, onSelect }: Props<Value>) {
  return (
    <View style={styles.group}>
      {title && <Text style={styles.title}>{title}</Text>}
      <View style={styles.row}>
        {options.map(({ value, label }) => (
          <Button key={value} label={label} selected={isSelected(value)} onPress={() => onSelect(value)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  title: { fontSize: 18, fontWeight: "600", color: "#111" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});

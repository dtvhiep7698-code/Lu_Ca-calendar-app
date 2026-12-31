import { StyleSheet, View } from "react-native";
import { Text, TextInput } from "./AppText";
import { t } from "../i18n";
import { COLORS } from "../lib/colors";

type Field<Key extends string> = { key: Key; label: string; maxLength: number };
type Props<Key extends string> = { fields: Field<Key>[]; values: Record<Key, string>; onChange: (values: Record<Key, string>) => void };

export const DAY_FIELD: Field<"day"> = { key: "day", label: t("convert.day"), maxLength: 2 };
export const MONTH_FIELD: Field<"month"> = { key: "month", label: t("convert.month"), maxLength: 2 };
export const DATE_FIELDS: Field<"day" | "month" | "year">[] = [DAY_FIELD, MONTH_FIELD, { key: "year", label: t("convert.year"), maxLength: 4 }];

export function NumberFields<Key extends string>({ fields, values, onChange }: Props<Key>) {
  return (
    <View style={styles.row}>
      {fields.map(({ key, label, maxLength }) => (
        <View key={key} style={styles.field}>
          <Text style={styles.label}>{label}</Text>
          <TextInput
            accessibilityLabel={label}
            keyboardType="number-pad"
            maxLength={maxLength}
            value={values[key]}
            onChangeText={(value) => onChange({ ...values, [key]: value.replace(/\D/g, "") })}
            style={styles.input}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  field: { flexGrow: 1, minWidth: 80, gap: 4 },
  label: { fontSize: 18, color: "#333" },
  input: { minHeight: 48, borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 10, paddingHorizontal: 12, fontSize: 22, color: "#111" },
});

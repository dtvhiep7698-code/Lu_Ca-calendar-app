import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { t } from "../i18n";
import { COLORS } from "../lib/colors";
import { getNote, saveNote } from "../lib/store";

const MAX_NOTE_LENGTH = 100;

export function DayNote({ date }: { date: string }) {
  const [note, setNote] = useState(() => getNote(date));

  const change = (value: string) => {
    setNote(value);
    saveNote(date, value);
  };

  return (
    <View style={styles.note}>
      <Text style={styles.label}>{t("day.note")}</Text>
      <TextInput
        accessibilityLabel={t("day.note")}
        maxLength={MAX_NOTE_LENGTH}
        multiline
        submitBehavior="blurAndSubmit"
        placeholder={t("day.noteHint")}
        placeholderTextColor="#6B5A3A"
        value={note}
        onChangeText={change}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  note: { margin: 14, marginTop: 0, padding: 10, gap: 2, backgroundColor: "#FFE998", borderRadius: 4 },
  label: { fontSize: 15, fontWeight: "600", color: COLORS.engraved },
  input: { minHeight: 48, padding: 0, fontSize: 18, color: COLORS.ink },
});

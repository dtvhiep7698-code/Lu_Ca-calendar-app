import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text, TextInput } from "./AppText";
import { t } from "../i18n";
import { COLORS } from "../lib/colors";
import { getNote, saveNote } from "../lib/store";

const MAX_NOTE_LENGTH = 100;

export function DayNote({ date, events }: { date: string; events: string[] }) {
  const [note, setNote] = useState(() => getNote(date));

  const change = (value: string) => {
    setNote(value);
    saveNote(date, value);
  };

  return (
    <View style={styles.note}>
      <Text style={styles.label}>{t("day.note")}</Text>
      {events.map((title, index) => <Text key={index} style={styles.event}>{`📌 ${title}`}</Text>)}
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
  note: { padding: 12, gap: 4, backgroundColor: "#FFE998", borderRadius: 4, boxShadow: "0 6px 12px rgba(60, 35, 10, 0.45)" },
  event: { fontSize: 19, fontWeight: "700", color: COLORS.accent },
  label: { fontSize: 17, fontWeight: "600", color: COLORS.engraved },
  input: { minHeight: 48, padding: 0, fontSize: 18, color: COLORS.ink },
});

import { getDocumentAsync } from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "../components/Button";
import { Screen } from "../components/Screen";
import { SwitchRow } from "../components/SwitchRow";
import { formatEventDetails, formatSchedule, t } from "../i18n";
import { COLORS } from "../lib/colors";
import { syncDeviceCalendar } from "../lib/deviceCalendar";
import { enableNotifications, syncReminders } from "../lib/notifications";
import { MAX_FILE_SIZE, parseSharedEvents, planImport, serializeEvents, type ImportItem } from "../lib/share";
import { importEvents, listEvents } from "../lib/store";

const FILE_NAME = "Lu_Ca-ngay-gio.json";

async function readPickedFile(): Promise<string | null> {
  const { assets } = await getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
  if (!assets) return null;
  const file = new File(assets[0].uri);
  try {
    return file.size > MAX_FILE_SIZE ? "" : await file.text();
  } finally {
    file.delete();
  }
}

function Preview({ item: { event, current, status } }: { item: ImportItem }) {
  const after = formatEventDetails(event);
  const before = current ? formatEventDetails(current) : [];
  return (
    <View style={styles.card}>
      <Text style={styles.status}>{t(`share.status.${status}`)}</Text>
      {status !== "update" && after.map((line, index) => <Text key={index} style={index === 0 ? styles.name : styles.body}>{line}</Text>)}
      {status === "update" && (
        <>
          <Text style={styles.name}>{event.title}</Text>
          <Text style={styles.body}>{t("share.before", { details: before.filter((line) => !after.includes(line)).join("; ") || t("share.nothing") })}</Text>
          <Text style={styles.body}>{t("share.after", { details: after.filter((line) => !before.includes(line)).join("; ") || t("share.nothing") })}</Text>
        </>
      )}
    </View>
  );
}

export default function ShareScreen() {
  const [events, setEvents] = useState(listEvents);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [items, setItems] = useState<ImportItem[]>([]);
  const [message, setMessage] = useState("");
  const selected = events.filter(({ id }) => !excluded.includes(id));
  const changes = items.filter(({ status }) => status !== "keep").map(({ event }) => event);

  const send = async () => {
    setMessage("");
    try {
      const file = new File(Paths.cache, FILE_NAME);
      file.create({ overwrite: true });
      await file.write(serializeEvents(selected));
      await shareAsync(file.uri, { mimeType: "application/json", dialogTitle: t("share.send") });
    } catch {
      setMessage(t("share.sendFailed"));
    }
  };

  const receive = async () => {
    setItems([]);
    setMessage("");
    try {
      const text = await readPickedFile();
      if (text === null) return;
      const incoming = parseSharedEvents(text);
      if (incoming) setItems(planImport(incoming, listEvents()));
      else setMessage(t("share.invalid"));
    } catch {
      setMessage(t("share.invalid"));
    }
  };

  const confirm = () => {
    try {
      importEvents(changes);
    } catch {
      setMessage(t("share.importFailed"));
      return;
    }
    setItems([]);
    setEvents(listEvents());
    setMessage(t("share.imported", { count: changes.length }));
    void syncReminders();
    void syncDeviceCalendar();
    void enableNotifications({ canOpenSettings: false });
  };

  return (
    <Screen hasNavigationBar title={t("share.title")}>
      {message !== "" && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
      {items.length > 0 ? (
        <>
          <Text accessibilityRole="header" style={styles.heading}>{t("share.preview")}</Text>
          {items.map((item) => <Preview key={item.event.id} item={item} />)}
          {changes.length > 0 ? <Button primary label={t("share.import", { count: changes.length })} onPress={confirm} /> : <Text style={styles.body}>{t("share.upToDate")}</Text>}
          <Button label={t(changes.length > 0 ? "event.cancel" : "share.close")} onPress={() => setItems([])} />
        </>
      ) : (
        <>
          <Text accessibilityRole="header" style={styles.heading}>{t("share.receiveTitle")}</Text>
          <Text style={styles.body}>{t("share.receiveHint")}</Text>
          <Button label={t("share.receive")} onPress={() => void receive()} />
          <Text accessibilityRole="header" style={styles.heading}>{t("share.sendTitle")}</Text>
          <Text style={styles.body}>{t(events.length === 0 ? "memorials.empty" : "share.sendHint")}</Text>
          {events.map((event) => (
            <SwitchRow
              key={event.id}
              label={event.title}
              detail={formatSchedule(event)}
              value={!excluded.includes(event.id)}
              onValueChange={(isSelected) => setExcluded((ids) => (isSelected ? ids.filter((id) => id !== event.id) : [...ids, event.id]))}
            />
          ))}
          {selected.length > 0 && <Button primary label={t("share.sendCount", { count: selected.length })} onPress={() => void send()} />}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 23, fontWeight: "700", color: COLORS.ink, marginTop: 8 },
  body: { fontSize: 18, color: COLORS.ink },
  message: { fontSize: 20, fontWeight: "700", color: COLORS.accent },
  card: { borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 12, padding: 14, gap: 4 },
  status: { fontSize: 17, fontWeight: "700", color: COLORS.accent },
  name: { fontSize: 21, fontWeight: "700", color: COLORS.ink },
});

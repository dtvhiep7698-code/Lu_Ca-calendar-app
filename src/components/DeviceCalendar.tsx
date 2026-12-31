import type { ExpoCalendar } from "expo-calendar";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { Text } from "./AppText";
import { t } from "../i18n";
import { CALENDAR_YEARS } from "../lib/calendarPlan";
import { COLORS } from "../lib/colors";
import { addToDeviceCalendar, removeFromDeviceCalendar, writableCalendars } from "../lib/deviceCalendar";
import type { LunarEvent } from "../lib/events";
import { listCalendarLinks } from "../lib/store";
import { Button } from "./Button";
import { Choices } from "./Choices";

const calendarLabel = ({ title, source }: ExpoCalendar) => (source.name && source.name !== title ? `${title} (${source.name})` : title);

export function DeviceCalendar({ event }: { event: LunarEvent }) {
  const [isAdded, setIsAdded] = useState(() => listCalendarLinks(event.id).length > 0);
  const [calendars, setCalendars] = useState<ExpoCalendar[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [canOpenSettings, setCanOpenSettings] = useState(false);

  const run = async (task: () => Promise<string>) => {
    if (isBusy) return;
    setIsBusy(true);
    setCanOpenSettings(false);
    setMessage(t("deviceCalendar.working"));
    try {
      setMessage(await task());
    } catch {
      setMessage(t("deviceCalendar.failed"));
      setCanOpenSettings(true);
    }
    setIsAdded(listCalendarLinks(event.id).length > 0);
    setIsBusy(false);
  };

  const chooseCalendar = () =>
    run(async () => {
      const found = await writableCalendars();
      setCanOpenSettings(!found);
      setCalendars(found ?? []);
      if (!found) return t("deviceCalendar.noPermission");
      return found.length === 0 ? t("deviceCalendar.none") : "";
    });

  const add = (calendarId: string) =>
    run(async () => {
      await addToDeviceCalendar(event, calendarId);
      setCalendars([]);
      return "";
    });

  const remove = () =>
    run(async () => {
      await removeFromDeviceCalendar(event.id);
      return t("deviceCalendar.removed");
    });

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>{t("deviceCalendar.title")}</Text>
      <Text style={styles.body}>{t(isAdded ? "deviceCalendar.added" : "deviceCalendar.hint", { years: CALENDAR_YEARS })}</Text>
      {!isBusy && isAdded && <Button label={t("deviceCalendar.remove")} onPress={() => void remove()} />}
      {!isBusy && !isAdded && calendars.length === 0 && <Button primary label={t("deviceCalendar.add")} onPress={() => void chooseCalendar()} />}
      {!isBusy && !isAdded && calendars.length > 0 && (
        <Choices
          title={t("deviceCalendar.choose")}
          options={calendars.map((calendar) => ({ value: calendar.id, label: calendarLabel(calendar) }))}
          isSelected={() => false}
          onSelect={(calendarId) => void add(calendarId)}
        />
      )}
      {message !== "" && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
      {canOpenSettings && <Button label={t("deviceCalendar.openSettings")} onPress={() => void Linking.openSettings()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 12, padding: 14, gap: 10 },
  title: { fontSize: 20, fontWeight: "700", color: COLORS.ink },
  body: { fontSize: 18, color: COLORS.ink },
  message: { fontSize: 18, fontWeight: "700", color: COLORS.accent },
});

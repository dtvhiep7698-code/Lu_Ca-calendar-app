import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import { Text } from "../../components/AppText";
import { Button } from "../../components/Button";
import { Screen } from "../../components/Screen";
import { useToday } from "../../hooks/useToday";
import { formatNext, formatSchedule, t } from "../../i18n";
import { COLORS } from "../../lib/colors";
import { daysBetween, nextOccurrences, type LunarEvent } from "../../lib/events";
import { enableNotifications, hasNotificationPermission } from "../../lib/notifications";
import { listEvents } from "../../lib/store";

export default function MemorialsScreen() {
  const today = useToday();
  const [events, setEvents] = useState<LunarEvent[]>([]);
  const [isNotificationOff, setIsNotificationOff] = useState(false);
  const checkPermission = useCallback(() => void hasNotificationPermission().then((isGranted) => setIsNotificationOff(!isGranted)), []);
  useFocusEffect(
    useCallback(() => {
      setEvents(listEvents());
      checkPermission();
    }, [checkPermission]),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", checkPermission);
    return () => subscription.remove();
  }, [checkPermission]);

  const items = events
    .map((event) => ({ event, next: nextOccurrences(event, today, 1).at(0) }))
    .sort((a, b) => (a.next ? daysBetween(today, a.next) : Infinity) - (b.next ? daysBetween(today, b.next) : Infinity) || a.event.title.localeCompare(b.event.title));

  return (
    <Screen title={t("tabs.memorials")}>
      <View style={styles.actions}>
        <Button label={t("memorials.add")} onPress={() => router.push("/event/new")} />
        <Button label={t("memorials.holidays")} onPress={() => router.push("/holidays")} />
        <Button label={t("share.title")} onPress={() => router.push("/share")} />
      </View>
      {isNotificationOff && (
        <View style={styles.item}>
          <Text style={styles.body}>{t("notification.off")}</Text>
          <Button primary label={t("notification.enable")} onPress={() => void enableNotifications({ canOpenSettings: true }).then((isGranted) => setIsNotificationOff(!isGranted))} />
        </View>
      )}
      {items.length === 0 && <Text style={styles.body}>{t("memorials.empty")}</Text>}
      {items.map(({ event, next }) => (
        <Pressable
          key={event.id}
          accessibilityRole="button"
          onPress={() => router.push(`/event/${event.id}`)}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <Text style={styles.title}>{event.title}</Text>
          <Text style={styles.lunar}>{formatSchedule(event)}</Text>
          <Text style={styles.body}>{formatNext(next, today)}</Text>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  item: { borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 12, padding: 16, gap: 4 },
  pressed: { backgroundColor: COLORS.window },
  title: { fontSize: 22, fontWeight: "700", color: "#111" },
  lunar: { fontSize: 18, fontWeight: "600", color: "#8C1D18" },
  body: { fontSize: 18, color: "#333" },
});

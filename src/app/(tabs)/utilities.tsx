import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "../../components/AppText";
import { solarToLunar, type SolarDate } from "../../../lunar";
import appConfig from "../../../app.json";
import { Button } from "../../components/Button";
import { Screen } from "../../components/Screen";
import { useToday } from "../../hooks/useToday";
import { useWeather } from "../../hooks/useWeather";
import { formatLunar, formatSolar, t } from "../../i18n";
import { toIsoDate } from "../../lib/calendar";
import { COLORS } from "../../lib/colors";
import { daysBetween, HOLIDAYS, nextHoliday } from "../../lib/events";
import { reminderSources } from "../../lib/notifications";
import { weatherIcon } from "../../lib/weather";

const LIST_LENGTH = 6;
const NEW_YEAR = HOLIDAYS[0];
const NUMERAL_FONT_SCALE = 1.3;

const showDay = (date: SolarDate) => router.navigate({ pathname: "/day", params: { date: toIsoDate(date) } });
const openPage = (url: string) => void Linking.openURL(url).catch(() => Alert.alert(t("links.failed")));

function WeatherCard() {
  const { place, weather, hasFailed, refresh } = useWeather();
  return (
    <View style={styles.card}>
      {weather && place ? (
        <View accessible style={styles.weather}>
          <Text maxFontSizeMultiplier={NUMERAL_FONT_SCALE} style={styles.temperature}>{`${weatherIcon(weather)} ${weather.temperature}°`}</Text>
          <View style={styles.weatherText}>
            <Text style={styles.name}>{place.name}</Text>
            <Text style={styles.body}>{t(`weather.${weather.condition}`)}</Text>
            <Text style={styles.body}>{t("weather.range", { low: weather.low, high: weather.high })}</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.body}>{!place ? t("weather.empty") : hasFailed ? t("weather.failed") : t("weather.loading", { place: place.name })}</Text>
      )}
      <View style={styles.row}>
        {hasFailed && <Button primary label={t("weather.retry")} onPress={refresh} />}
        <Button label={t(place ? "weather.change" : "weather.choose")} onPress={() => router.push("/place")} />
        {weather && (
          <Text accessibilityRole="link" onPress={() => openPage("https://open-meteo.com/")} style={styles.source}>
            {t("weather.source")}
          </Text>
        )}
      </View>
    </View>
  );
}

function NewYearCountdown({ today }: { today: SolarDate }) {
  const date = nextHoliday(NEW_YEAR, today);
  if (!date) return null;
  const days = daysBetween(today, date);
  return (
    <Pressable accessibilityRole="button" onPress={() => showDay(date)} style={styles.newYear}>
      {days > 0 && <Text maxFontSizeMultiplier={NUMERAL_FONT_SCALE} style={styles.newYearDays}>{days}</Text>}
      <Text style={styles.newYearText}>{t(days > 0 ? "countdown.newYear" : "countdown.newYearToday")}</Text>
      <Text style={styles.newYearDate}>{formatSolar(date)}</Text>
    </Pressable>
  );
}

function upcoming(today: SolarDate) {
  return reminderSources()
    .filter(({ id }) => id !== NEW_YEAR.id)
    .flatMap(({ id, title, nextDates }) => nextDates(today, 1).map((date) => ({ id, title, date, days: daysBetween(today, date) })))
    .sort((a, b) => a.days - b.days)
    .slice(0, LIST_LENGTH);
}

export default function UtilitiesScreen() {
  const today = useToday();
  const [, setFocusCount] = useState(0);
  useFocusEffect(useCallback(() => setFocusCount((count) => count + 1), []));

  return (
    <Screen title={t("tabs.utilities")}>
      <WeatherCard />
      <NewYearCountdown today={today} />
      <View style={styles.row}>
        <View style={styles.link}>
          <Button primary label={t("links.fortune")} onPress={() => openPage(appConfig.expo.extra.fortuneUrl)} />
        </View>
        <View style={styles.link}>
          <Button primary label={t("links.prayers")} onPress={() => openPage(appConfig.expo.extra.prayersUrl)} />
        </View>
      </View>
      <Button label={t("convert.title")} onPress={() => router.push("/convert")} />
      <Text style={styles.linkNote}>{t("links.note")}</Text>
      <Text accessibilityRole="header" style={styles.heading}>{t("countdown.title")}</Text>
      {upcoming(today).map(({ id, title, date, days }) => (
        <Pressable key={id} accessibilityRole="button" onPress={() => showDay(date)} style={({ pressed }) => [styles.card, styles.item, pressed && styles.pressed]}>
          <View style={styles.itemText}>
            <Text style={styles.name}>{title}</Text>
            <Text style={styles.body}>{formatSolar(date)}</Text>
            <Text style={styles.lunar}>{formatLunar(solarToLunar(date))}</Text>
          </View>
          <View style={styles.count}>
            {days > 0 && <Text maxFontSizeMultiplier={NUMERAL_FONT_SCALE} style={styles.days}>{days}</Text>}
            <Text maxFontSizeMultiplier={NUMERAL_FONT_SCALE} style={styles.unit}>{t(days === 0 ? "date.today" : days === 1 ? "countdown.day" : "countdown.days")}</Text>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 12, padding: 14, gap: 8 },
  pressed: { backgroundColor: COLORS.window },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  weather: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16 },
  weatherText: { flexGrow: 1 },
  temperature: { fontSize: 46, fontWeight: "800", color: COLORS.ink },
  source: { fontSize: 14, paddingVertical: 14, color: COLORS.engraved, textDecorationLine: "underline" },
  newYear: { alignItems: "center", backgroundColor: COLORS.sunday, borderRadius: 12, padding: 14 },
  newYearDays: { fontSize: 88, lineHeight: 96, fontWeight: "900", color: "#FFE07A", includeFontPadding: false },
  newYearText: { fontSize: 22, fontWeight: "800", color: "#fff", textAlign: "center" },
  newYearDate: { fontSize: 19, fontWeight: "600", color: "#fff", textAlign: "center" },
  link: { flexGrow: 1, minWidth: 130 },
  linkNote: { fontSize: 16, color: COLORS.ink },
  heading: { fontSize: 23, fontWeight: "700", color: COLORS.ink, marginTop: 4 },
  item: { flexDirection: "row", alignItems: "center" },
  itemText: { flex: 1 },
  name: { fontSize: 21, fontWeight: "700", color: COLORS.ink },
  body: { fontSize: 18, color: COLORS.ink },
  lunar: { fontSize: 18, fontWeight: "700", color: COLORS.accent },
  count: { minWidth: 84, alignItems: "center" },
  days: { fontSize: 42, lineHeight: 46, fontWeight: "900", color: COLORS.accent, includeFontPadding: false },
  unit: { fontSize: 18, fontWeight: "700", color: COLORS.accent },
});

import { router, useLocalSearchParams } from "expo-router";
import { useRef } from "react";
import { Image, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { solarToLunar, toJulianDay, type SolarDate } from "../../../lunar";
import { Button } from "../../components/Button";
import { DayNote } from "../../components/DayNote";
import { WoodBackground } from "../../components/WoodBackground";
import { useToday } from "../../hooks/useToday";
import { formatCanChi, formatLunar, formatSolar, names, t } from "../../i18n";
import { dayCanChi, isSupportedSolarDate, lunarMonthLength, monthCanChi, parseIsoDate, solarTerm, toIsoDate, weekdayIndex, yearCanChi } from "../../lib/calendar";
import { COLORS, dayColor } from "../../lib/colors";
import { addDays } from "../../lib/events";
import { PHOTOS } from "../../lib/photos";

const SWIPE_DISTANCE = 50;
const NUMERAL_FONT_SCALE = 1.2;

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View accessible style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function Leaf({ solar }: { solar: SolarDate }) {
  const lunar = solarToLunar(solar);
  const term = solarTerm(solar);
  const termName = names("names.solarTerms")[term.index];
  const monthName = names("names.lunarMonths")[lunar.month - 1];
  const color = dayColor(solar);
  const length = t(lunarMonthLength(lunar) === 30 ? "day.fullMonth" : "day.shortMonth");
  return (
    <View style={styles.leaf}>
      <View style={styles.binding}>
        <Text style={styles.month}>{names("names.solarMonths")[solar.month - 1]}</Text>
        <Text style={styles.month}>{solar.year}</Text>
      </View>
      <Image accessible={false} source={PHOTOS[toJulianDay(solar) % PHOTOS.length]} style={styles.photo} />
      <View accessible accessibilityRole="header" accessibilityLiveRegion="polite" accessibilityLabel={formatSolar(solar)} style={styles.center}>
        <Text maxFontSizeMultiplier={NUMERAL_FONT_SCALE} style={[styles.solarDay, { color }]}>{solar.day}</Text>
        <Text style={[styles.weekday, { color }]}>{names("names.weekdays")[weekdayIndex(solar)]}</Text>
      </View>
      <View accessible accessibilityLabel={`${formatLunar(lunar)}. ${length}. ${t("date.lunarYear", { year: lunar.year })}`} style={styles.lunar}>
        <Text style={styles.lunarHeading}>{t("day.lunarCalendar")}</Text>
        <Text maxFontSizeMultiplier={NUMERAL_FONT_SCALE} style={styles.lunarDay}>{lunar.day}</Text>
        <Text style={styles.lunarMonth}>{t(lunar.isLeapMonth ? "day.lunarLeapMonth" : "day.lunarMonth", { month: monthName, length })}</Text>
      </View>
      <View style={styles.details}>
        <Detail label={t("day.canChiDay")} value={formatCanChi(dayCanChi(solar))} />
        <Detail label={t("day.canChiMonth")} value={formatCanChi(monthCanChi(lunar))} />
        <Detail label={t("day.canChiYear")} value={formatCanChi(yearCanChi(lunar))} />
      </View>
      <View style={styles.term}>
        <Detail label={t("day.solarTerm")} value={term.startsToday ? t("day.solarTermStarts", { name: termName }) : termName} />
      </View>
      <DayNote key={toIsoDate(solar)} date={toIsoDate(solar)} />
    </View>
  );
}

export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const today = useToday();
  const touchStart = useRef({ x: 0, y: 0 });
  const solar = date ? parseIsoDate(date) : today;

  const move = (days: number) => {
    const next = solar && addDays(solar, days);
    if (next && isSupportedSolarDate(next)) router.setParams({ date: toIsoDate(next) });
  };

  return (
    <WoodBackground>
      <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
        <View style={styles.actions}>
          <Button label="←" accessibilityLabel={t("day.previous")} onPress={() => move(-1)} />
          <Button label={t("calendar.today")} onPress={() => router.setParams({ date: undefined })} />
          <Button label="→" accessibilityLabel={t("day.next")} onPress={() => move(1)} />
        </View>
        <KeyboardAvoidingView behavior="padding" style={styles.screen}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            onTouchStart={({ nativeEvent }) => {
              touchStart.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
            }}
            onTouchEnd={({ nativeEvent }) => {
              const distance = nativeEvent.pageX - touchStart.current.x;
              if (Math.abs(distance) > Math.max(SWIPE_DISTANCE, 2 * Math.abs(nativeEvent.pageY - touchStart.current.y))) move(distance < 0 ? 1 : -1);
            }}
          >
            {solar ? <Leaf solar={solar} /> : <Text style={styles.invalid}>{t("day.invalid")}</Text>}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  actions: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 8 },
  content: { flexGrow: 1, padding: 16, paddingTop: 10 },
  leaf: { flexGrow: 1, backgroundColor: COLORS.paper, borderRadius: 4, overflow: "hidden", elevation: 8, boxShadow: "0 4 10 rgba(60, 35, 10, 0.4)" },
  binding: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", backgroundColor: COLORS.sunday, paddingHorizontal: 16, paddingVertical: 8 },
  month: { fontSize: 20, fontWeight: "700", color: "#fff", textTransform: "uppercase" },
  photo: { width: "100%", height: undefined, aspectRatio: 16 / 9 },
  center: { alignItems: "center" },
  solarDay: { fontSize: 116, lineHeight: 122, fontWeight: "900", includeFontPadding: false },
  weekday: { fontSize: 24, fontWeight: "700", textTransform: "uppercase" },
  lunar: { alignItems: "center", marginTop: 8, marginHorizontal: 16, paddingTop: 8, borderTopWidth: 1, borderColor: "#D9C9A3" },
  lunarHeading: { fontSize: 16, color: COLORS.engraved },
  lunarDay: { fontSize: 60, lineHeight: 64, fontWeight: "800", color: COLORS.accent, includeFontPadding: false },
  lunarMonth: { fontSize: 20, fontWeight: "700", color: COLORS.accent, textAlign: "center", textTransform: "uppercase" },
  details: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around", gap: 8, padding: 12 },
  detail: { alignItems: "center" },
  detailLabel: { fontSize: 15, color: COLORS.engraved },
  detailValue: { fontSize: 18, fontWeight: "600", color: COLORS.ink, textAlign: "center" },
  term: { paddingBottom: 14 },
  invalid: { fontSize: 20, color: COLORS.ink },
});

import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Image, PixelRatio, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text, useFontScale } from "../../components/AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { cellScale, MAX_DIGIT_SCALE, MAX_FONT_SCALE, MonthGrid } from "../../components/MonthGrid";
import { WeatherButton } from "../../components/WeatherButton";
import { WoodBackground } from "../../components/WoodBackground";
import { useToday } from "../../hooks/useToday";
import { names, t } from "../../i18n";
import { monthAt, monthDays, monthIndex, MONTH_COUNT, parseIsoDate } from "../../lib/calendar";
import { COLORS } from "../../lib/colors";
import { reminderSources } from "../../lib/notifications";
import { dataVersion, listNotes } from "../../lib/store";

const PLAQUE_MARGIN = 10;
const PLAQUE_BORDER = 1;
const WIDE_SCREEN = 520;
const ROW_HEIGHT = 74;
const MONTH_INDEXES = Array.from({ length: MONTH_COUNT }, (_, index) => index);

function lunarMonths(index: number): string {
  const labels = monthDays(index).map(({ lunar }) => (lunar.isLeapMonth ? t("date.leapMonth", { month: lunar.month }) : String(lunar.month)));
  return [...new Set(labels)].join(", ");
}

const readMarks = () => ({ version: dataVersion(), notes: listNotes(), sources: reminderSources() });

export default function CalendarScreen() {
  const { date, request } = useLocalSearchParams<{ date?: string; request?: string }>();
  const { width } = useWindowDimensions();
  const fontScale = useFontScale();
  const pageWidth = PixelRatio.roundToNearestPixel(width - 2 * (PLAQUE_MARGIN + PLAQUE_BORDER));
  const isWide = width / fontScale >= WIDE_SCREEN;
  const today = useToday();
  const todayIndex = monthIndex(today);
  const [index, setIndex] = useState(todayIndex);
  const [selected, setSelected] = useState<ReturnType<typeof parseIsoDate>>(null);
  const [{ notes, sources }, setMarks] = useState(readMarks);
  useFocusEffect(useCallback(() => setMarks((marks) => (marks.version === dataVersion() ? marks : readMarks())), []));
  const [gridHeight, setGridHeight] = useState(0);
  const list = useRef<FlatList<number>>(null);

  const showMonth = (next: number) => {
    if (next < 0 || next >= MONTH_COUNT) return;
    setIndex(next);
    list.current?.scrollToIndex({ index: next, animated: false });
  };

  useEffect(() => {
    const target = parseIsoDate(date ?? "");
    if (!target) return;
    setSelected(target);
    showMonth(monthIndex(target));
  }, [date, request]);

  const heading = (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLiveRegion="polite"
      accessibilityActions={[{ name: "increment", label: t("calendar.nextMonth") }, { name: "decrement", label: t("calendar.previousMonth") }]}
      onAccessibilityAction={({ nativeEvent }) => showMonth(index + (nativeEvent.actionName === "increment" ? 1 : -1))}
      style={isWide && styles.wideHeading}
    >
      <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} adjustsFontSizeToFit style={styles.title}>{t("calendar.month", monthAt(index))}</Text>
      <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} adjustsFontSizeToFit style={styles.subtitle}>{t("calendar.lunarMonths", { months: lunarMonths(index) })}</Text>
    </View>
  );

  return (
    <WoodBackground>
      <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <WeatherButton />
            {isWide && heading}
            <Button
              label={t("calendar.today")}
              onPress={() => {
                setSelected(null);
                showMonth(todayIndex);
              }}
            />
          </View>
          {!isWide && heading}
          <Pressable accessibilityRole="search" onPress={() => router.push("/convert")} style={({ pressed }) => [styles.search, pressed && styles.pressed]}>
            <Text maxFontSizeMultiplier={MAX_DIGIT_SCALE} numberOfLines={1} style={styles.searchText}>{`🔍  ${t("calendar.search")}`}</Text>
          </Pressable>
          <View style={styles.plaque}>
            <Image accessible={false} source={require("../../../assets/stripes.png")} resizeMode="repeat" fadeDuration={0} style={styles.weekend} />
            <View style={styles.weekdays}>
              {names("names.weekdaysShort").map((name) => (
                <Text key={name} maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} adjustsFontSizeToFit style={styles.weekday}>{name}</Text>
              ))}
            </View>
            <FlatList
              key={pageWidth}
              ref={list}
              style={[styles.list, { width: pageWidth, minHeight: 6 * ROW_HEIGHT * Math.min(cellScale(pageWidth), 1) * Math.min(fontScale, MAX_DIGIT_SCALE) }]}
              onLayout={({ nativeEvent }) => setGridHeight(nativeEvent.layout.height)}
              data={MONTH_INDEXES}
              extraData={[today, notes, sources, selected, gridHeight]}
              keyExtractor={String}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={index}
              initialNumToRender={1}
              maxToRenderPerBatch={2}
              windowSize={3}
              getItemLayout={(_, item) => ({ length: pageWidth, offset: pageWidth * item, index: item })}
              onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / pageWidth))}
              renderItem={({ item }) => (
                <MonthGrid
                  index={item}
                  width={pageWidth}
                  height={gridHeight}
                  notes={notes}
                  sources={sources}
                  todayDay={item === todayIndex ? today.day : null}
                  selectedDay={selected && item === monthIndex(selected) ? selected.day : null}
                />
              )}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: 8, gap: 10 },
  wideHeading: { flex: 1 },
  title: { fontSize: 28, fontWeight: "800", color: COLORS.engraved, textAlign: "center" },
  subtitle: { fontSize: 17, fontWeight: "600", color: COLORS.accent, textAlign: "center" },
  search: { minHeight: 48, justifyContent: "center", marginHorizontal: 12, marginVertical: 8, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper },
  pressed: { opacity: 0.6 },
  searchText: { fontSize: 18, color: COLORS.engraved },
  plaque: { flexGrow: 1, marginHorizontal: PLAQUE_MARGIN, marginBottom: 18, backgroundColor: "#D9B98A", borderRadius: 8, overflow: "hidden", borderWidth: PLAQUE_BORDER, borderColor: "#A9743F", boxShadow: "0 8px 16px rgba(60, 35, 10, 0.55)" },
  weekend: { position: "absolute", top: 0, right: 0, height: "100%", width: `${200 / 7}%` },
  weekdays: { flexDirection: "row", backgroundColor: COLORS.bar, paddingVertical: 6 },
  weekday: { flex: 1, paddingHorizontal: 3, textAlign: "center", fontSize: 18, fontWeight: "800", color: COLORS.engraved },
  list: { flexGrow: 1 },
});

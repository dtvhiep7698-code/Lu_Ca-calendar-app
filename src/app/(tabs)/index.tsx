import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { MAX_DIGIT_SCALE, MAX_FONT_SCALE, MonthGrid } from "../../components/MonthGrid";
import { WoodBackground } from "../../components/WoodBackground";
import { useToday } from "../../hooks/useToday";
import { useWeather } from "../../hooks/useWeather";
import { names, t } from "../../i18n";
import { monthAt, monthDays, monthIndex, MONTH_COUNT } from "../../lib/calendar";
import { COLORS } from "../../lib/colors";
import { listNotes } from "../../lib/store";
import { weatherIcon } from "../../lib/weather";

const PLAQUE_MARGIN = 10;
const PLAQUE_BORDER = 1;
const MONTH_INDEXES = Array.from({ length: MONTH_COUNT }, (_, index) => index);

function lunarMonths(index: number): string {
  const labels = monthDays(index).map(({ lunar }) => (lunar.isLeapMonth ? t("date.leapMonth", { month: lunar.month }) : String(lunar.month)));
  return [...new Set(labels)].join(", ");
}

export default function CalendarScreen() {
  const { width, fontScale } = useWindowDimensions();
  const pageWidth = width - 2 * (PLAQUE_MARGIN + PLAQUE_BORDER);
  const today = useToday();
  const { place, weather } = useWeather();
  const todayIndex = monthIndex(today);
  const [index, setIndex] = useState(todayIndex);
  const currentIndex = useRef(todayIndex);
  const [notes, setNotes] = useState(listNotes);
  useFocusEffect(useCallback(() => setNotes(listNotes()), []));
  const list = useRef<FlatList<number>>(null);

  const selectMonth = (next: number) => {
    currentIndex.current = next;
    setIndex(next);
  };

  const showMonth = (next: number) => {
    if (next < 0 || next >= MONTH_COUNT) return;
    selectMonth(next);
    list.current?.scrollToIndex({ index: next, animated: false });
  };

  return (
    <WoodBackground>
      <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Button label="←" accessibilityLabel={t("calendar.previousMonth")} onPress={() => showMonth(currentIndex.current - 1)} />
            <View style={styles.heading} accessibilityLiveRegion="polite">
              <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} adjustsFontSizeToFit style={styles.title}>{t("calendar.month", monthAt(index))}</Text>
              <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} adjustsFontSizeToFit style={styles.subtitle}>{t("calendar.lunarMonths", { months: lunarMonths(index) })}</Text>
            </View>
            <Button label="→" accessibilityLabel={t("calendar.nextMonth")} onPress={() => showMonth(currentIndex.current + 1)} />
          </View>
          <View style={styles.actions}>
            <Button label={t("calendar.today")} onPress={() => showMonth(todayIndex)} />
            <Button label={t("calendar.convert")} onPress={() => router.push("/convert")} />
            <Button
              label={weather ? `${weatherIcon(weather)} ${weather.temperature}°` : t("weather.title")}
              accessibilityLabel={weather && place ? t("weather.spoken", { place: place.name, temperature: weather.temperature, condition: t(`weather.${weather.condition}`) }) : undefined}
              onPress={() => (place ? router.navigate("/utilities") : router.push("/place"))}
            />
          </View>
          <View style={styles.plaque}>
            <Image accessible={false} source={require("../../../assets/stripes.png")} resizeMode="repeat" fadeDuration={0} style={styles.weekend} />
            <View style={styles.weekdays}>
              {names("names.weekdaysShort").map((name) => (
                <Text key={name} maxFontSizeMultiplier={MAX_FONT_SCALE} style={styles.weekday}>{name}</Text>
              ))}
            </View>
            <FlatList
              key={width}
              ref={list}
              style={[styles.list, { minHeight: 6 * 72 * Math.min(fontScale, MAX_DIGIT_SCALE) }]}
              data={MONTH_INDEXES}
              extraData={[today, notes]}
              keyExtractor={String}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={index}
              initialNumToRender={1}
              maxToRenderPerBatch={2}
              windowSize={5}
              getItemLayout={(_, item) => ({ length: pageWidth, offset: pageWidth * item, index: item })}
              onMomentumScrollEnd={(event) => selectMonth(Math.round(event.nativeEvent.contentOffset.x / pageWidth))}
              renderItem={({ item }) => <MonthGrid index={item} width={pageWidth} notes={notes} todayDay={item === todayIndex ? today.day : null} />}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 8, gap: 8 },
  heading: { flex: 1, alignItems: "center" },
  title: { fontSize: 26, fontWeight: "700", color: COLORS.engraved, textAlign: "center" },
  subtitle: { fontSize: 17, fontWeight: "600", color: COLORS.accent, textAlign: "center" },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, paddingVertical: 8 },
  plaque: { flexGrow: 1, marginHorizontal: PLAQUE_MARGIN, marginBottom: 12, backgroundColor: "rgba(150, 95, 40, 0.22)", borderRadius: 8, overflow: "hidden", borderWidth: PLAQUE_BORDER, borderColor: "#A9743F" },
  weekend: { position: "absolute", top: 0, right: 0, height: "100%", width: `${200 / 7}%` },
  weekdays: { flexDirection: "row", backgroundColor: COLORS.bar, paddingVertical: 6 },
  weekday: { flex: 1, textAlign: "center", fontSize: 18, fontWeight: "800", color: COLORS.engraved },
  content: { flexGrow: 1 },
  list: { flexGrow: 1 },
});

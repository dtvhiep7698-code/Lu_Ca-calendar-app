import { router } from "expo-router";
import { memo, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatLunar, formatSolar, t } from "../i18n";
import { monthDays, toIsoDate, weekdayIndex, type CalendarDay } from "../lib/calendar";
import { COLORS } from "../lib/colors";

export const MAX_FONT_SCALE = 1.4;
export const MAX_DIGIT_SCALE = 1.15;
const LUNAR_FONT_SIZE = 29;
const LUNAR_DIGITS_WIDTH = 33;
const PAGE_PADDING = 3;
const CELL_FRAME = 12;
const SWIPE_DISTANCE = 24;

function lunarLabel({ solar, lunar }: CalendarDay): string {
  if (lunar.day !== 1 && solar.day !== 1) return String(lunar.day);
  return `${lunar.day}/${lunar.month}${lunar.isLeapMonth ? t("calendar.leapMark") : ""}`;
}

export const MonthGrid = memo(function MonthGrid({ index, width, notes, todayDay }: { index: number; width: number; notes: Record<string, string>; todayDay: number | null }) {
  const pressStartX = useRef(0);
  const digitScale = Math.min(MAX_DIGIT_SCALE, ((width - 2 * PAGE_PADDING) / 7 - CELL_FRAME) / LUNAR_DIGITS_WIDTH);
  const maxDigitScale = Math.max(1, digitScale);
  const lunarFontSize = LUNAR_FONT_SIZE * Math.min(1, digitScale);
  const days = monthDays(index);
  const blanks = weekdayIndex(days[0].solar);
  const weeks = Array.from({ length: Math.ceil((blanks + days.length) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, column): CalendarDay | undefined => days[week * 7 + column - blanks]),
  );
  return (
    <View style={[styles.page, { width }]}>
      {weeks.map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((day, column) => {
            if (!day) return <View key={column} style={styles.cell} />;
            const isToday = day.solar.day === todayDay;
            const label = lunarLabel(day);
            const date = toIsoDate(day.solar);
            const note = notes[date];
            const spoken = `${formatSolar(day.solar)}. ${formatLunar(day.lunar)}${note ? `. ${t("day.note")}: ${note}` : ""}`;
            return (
              <Pressable
                key={column}
                accessibilityRole="button"
                accessibilityLabel={isToday ? `${t("date.today")}. ${spoken}` : spoken}
                onPressIn={(event) => {
                  pressStartX.current = event.nativeEvent.pageX;
                }}
                onPress={(event) => {
                  if (Math.abs(event.nativeEvent.pageX - pressStartX.current) < SWIPE_DISTANCE) router.navigate({ pathname: "/day", params: { date } });
                }}
                style={({ pressed }) => [styles.cell, isToday && styles.today, pressed && styles.pressed]}
              >
                <Text maxFontSizeMultiplier={maxDigitScale} style={styles.solar}>{day.solar.day}</Text>
                <Text maxFontSizeMultiplier={label.length > 2 ? 1.1 : maxDigitScale} numberOfLines={1} adjustsFontSizeToFit={label.length > 2} style={[styles.lunar, { fontSize: label.length > 2 ? 17 : lunarFontSize }]}>
                  {label}
                </Text>
                {note && <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} style={styles.note}>{note}</Text>}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  page: { flex: 1, padding: PAGE_PADDING },
  week: { flex: 1, flexDirection: "row" },
  cell: { flex: 1, margin: 3, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.window, borderWidth: 2, borderTopColor: "#94652F", borderLeftColor: "#A9743F", borderRightColor: "#FBF4E0", borderBottomColor: "#FBF4E0" },
  today: { backgroundColor: "#FFF", borderWidth: 3, borderTopColor: COLORS.accent, borderLeftColor: COLORS.accent, borderRightColor: COLORS.accent, borderBottomColor: COLORS.accent },
  pressed: { backgroundColor: "#E2CF9F" },
  solar: { fontSize: 26, lineHeight: 30, fontWeight: "700", color: COLORS.ink },
  lunar: { lineHeight: 33, fontWeight: "800", color: COLORS.accent },
  note: { alignSelf: "stretch", paddingHorizontal: 2, fontSize: 12, textAlign: "center", color: COLORS.ink, backgroundColor: "#FFE07A" },
});

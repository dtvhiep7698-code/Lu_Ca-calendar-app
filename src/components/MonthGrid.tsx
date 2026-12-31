import { router } from "expo-router";
import { memo, useMemo, useRef } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Text, useFontScale } from "./AppText";
import { formatLunar, formatSolar, t } from "../i18n";
import { monthDays, toIsoDate, weekdayIndex, type CalendarDay } from "../lib/calendar";
import { COLORS } from "../lib/colors";
import { eventTitles, isPublicHoliday, isTet } from "../lib/events";
import type { ReminderSource } from "../lib/reminders";

export const MAX_FONT_SCALE = 1.4;
export const MAX_DIGIT_SCALE = 1.15;
const SWIPE_DISTANCE = 24;
const PAGE_PADDING = 3;
const CELL_FRAME = 12;
const PHONE_CELL_WIDTH = 42;
const WIDE_CELL_WIDTH = 60;
const PHONE_CELL_HEIGHT = 62;
const DIGITS_HEIGHT = 48;

export function cellScale(width: number): number {
  return Math.min(1.6, Math.max(0.75, ((width - 2 * PAGE_PADDING) / 7 - CELL_FRAME) / PHONE_CELL_WIDTH));
}

function lunarLabel({ solar, lunar }: CalendarDay): string {
  if (lunar.day !== 1 && solar.day !== 1) return String(lunar.day);
  return `${lunar.day}/${lunar.month}${lunar.isLeapMonth ? t("calendar.leapMark") : ""}`;
}

type Props = { index: number; width: number; height: number; notes: Record<string, string>; sources: ReminderSource[]; todayDay: number | null; selectedDay: number | null };

export const MonthGrid = memo(function MonthGrid({ index, width, height, notes, sources, todayDay, selectedDay }: Props) {
  const pressStartX = useRef(0);
  const days = monthDays(index);
  const titles = useMemo(() => eventTitles(sources, days[0].solar, days[days.length - 1].solar), [sources, index]);
  const blanks = weekdayIndex(days[0].solar);
  const weeks = Array.from({ length: Math.ceil((blanks + days.length) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, column): CalendarDay | undefined => days[week * 7 + column - blanks]),
  );
  const digitScale = Math.min(useFontScale(), MAX_DIGIT_SCALE);
  const cellHeight = (height - 2 * PAGE_PADDING) / weeks.length - CELL_FRAME + 2;
  const scale = Math.max(0.75, Math.min(cellScale(width), cellHeight / PHONE_CELL_HEIGHT / digitScale));
  const isWide = cellScale(width) * PHONE_CELL_WIDTH >= WIDE_CELL_WIDTH;
  const solarSize = { fontSize: 28 * scale, lineHeight: 30 * scale };
  const lunarSize = { fontSize: 16 * scale, lineHeight: 18 * scale };
  const noteSize = { fontSize: isWide ? 15 : 12, lineHeight: isWide ? 18 : 14 };
  const noteLines = cellHeight - DIGITS_HEIGHT * scale * digitScale >= 1.8 * noteSize.lineHeight * digitScale ? 2 : 1;
  return (
    <View style={[styles.page, { width }]}>
      {weeks.map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((day, column) => {
            if (!day) return <View key={column} style={[styles.cell, styles.blank]} />;
            const isToday = day.solar.day === todayDay;
            const label = lunarLabel(day);
            const date = toIsoDate(day.solar);
            const events = titles[date] ?? [];
            const note = [...events, notes[date]].filter(Boolean).join("; ");
            const spoken = `${formatSolar(day.solar)}. ${formatLunar(day.lunar)}${note ? `. ${t("day.note")}: ${note}` : ""}`;
            return (
              <Pressable
                key={column}
                accessibilityRole="button"
                accessibilityLabel={isToday ? `${t("date.today")}. ${spoken}` : spoken}
                accessibilityState={{ selected: day.solar.day === selectedDay }}
                onPressIn={(event) => {
                  pressStartX.current = event.nativeEvent.pageX;
                }}
                onPress={(event) => {
                  if (Math.abs(event.nativeEvent.pageX - pressStartX.current) < SWIPE_DISTANCE) router.navigate({ pathname: "/day", params: { date } });
                }}
                style={({ pressed }) => [styles.cell, isToday && styles.today, day.solar.day === selectedDay && styles.selected, pressed && styles.pressed]}
              >
                <Text maxFontSizeMultiplier={MAX_DIGIT_SCALE} numberOfLines={1} style={[styles.solar, solarSize, (column === 6 || isPublicHoliday(day.solar, day.lunar)) && styles.red]}>{day.solar.day}</Text>
                <Text maxFontSizeMultiplier={MAX_DIGIT_SCALE} numberOfLines={1} adjustsFontSizeToFit={label.length > 2} style={[styles.lunar, lunarSize]}>{label}</Text>
                {note !== "" && <Text maxFontSizeMultiplier={MAX_DIGIT_SCALE} numberOfLines={noteLines} style={[styles.note, noteSize]}>{note}</Text>}
                {events.length > 0 && <Text allowFontScaling={false} style={[styles.pin, { fontSize: isWide ? 20 : 12 }]}>📌</Text>}
                {isTet(day.lunar) && <Image accessible={false} source={require("../../assets/mai.png")} style={[styles.blossom, isWide && styles.wideBlossom]} />}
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
  blank: { opacity: 0.55 },
  today: { backgroundColor: "#FFF", borderWidth: 3, borderTopColor: COLORS.accent, borderLeftColor: COLORS.accent, borderRightColor: COLORS.accent, borderBottomColor: COLORS.accent },
  selected: { backgroundColor: "#FFE998", borderWidth: 3, borderTopColor: COLORS.engraved, borderLeftColor: COLORS.engraved, borderRightColor: COLORS.engraved, borderBottomColor: COLORS.engraved },
  pressed: { backgroundColor: "#E2CF9F" },
  solar: { fontWeight: "700", color: COLORS.ink },
  red: { color: COLORS.sunday },
  lunar: { fontWeight: "700", color: COLORS.accent },
  note: { alignSelf: "stretch", paddingHorizontal: 1, textAlign: "center", color: COLORS.ink, backgroundColor: "#FFE07A" },
  pin: { position: "absolute", top: -9, right: -7 },
  blossom: { position: "absolute", top: -7, left: -3, width: 18, height: 18 },
  wideBlossom: { width: 28, height: 28 },
});

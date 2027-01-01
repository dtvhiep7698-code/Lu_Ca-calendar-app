import { Image, StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import { solarToLunar, toJulianDay, type SolarDate } from "../../lunar";
import { formatCanChi, names, t } from "../i18n";
import { dayCanChi, lunarMonthLength, monthCanChi, solarTerm, weekdayIndex, yearCanChi } from "../lib/calendar";
import { COLORS, dayColor } from "../lib/colors";
import { isWeakDevice } from "../lib/device";
import { isTet, pictureOfYear } from "../lib/events";
import { PHOTOS, TET_PICTURES } from "../lib/photos";

const LONG_TEXT = 16;

function Line({ style, children }: { style: StyleProp<TextStyle>; children: string }) {
  return <Text allowFontScaling={false} style={style}>{children}</Text>;
}

export function DayLeaf({ solar, width, height }: { solar: SolarDate; width: number; height: number }) {
  const lunar = solarToLunar(solar);
  const term = solarTerm(solar);
  const color = dayColor(solar);
  const month = names("names.lunarMonths")[lunar.month - 1];
  const length = t(lunarMonthLength(lunar) === 30 ? "day.fullMonth" : "day.shortMonth");
  const unit = Math.min(width / 380, height / 480);
  const text = (size: number) => ({ fontSize: size * unit, lineHeight: size * unit * 1.25 });
  const detail = (value: string) => <Line style={[styles.detail, text(value.length > LONG_TEXT ? 14 : 17)]}>{value}</Line>;
  const numeral = (size: number) => ({ fontSize: size, lineHeight: size * 1.05 });
  const cloud = { tintColor: color, width: 150 * unit, height: 28 * unit };
  return (
    <View style={[styles.leaf, { backgroundImage: `linear-gradient(to bottom, ${color}40, ${color}0D 45%, ${color}38)` }]}>
      <Image accessible={false} source={require("../../assets/cloud.png")} style={[styles.cloud, cloud, { top: 74 * unit, left: -30 * unit }]} />
      <Image accessible={false} source={require("../../assets/cloud.png")} style={[styles.cloud, cloud, { top: 150 * unit, right: -34 * unit }]} />
      <View style={[styles.header, { paddingHorizontal: 16 * unit, paddingTop: 14 * unit }]}>
        <Line style={[styles.month, text(17), { color }]}>{names("names.solarMonthsOther")[solar.month - 1]}</Line>
        <Line style={[styles.year, text(27), { color }]}>{String(solar.year)}</Line>
        <Line style={[styles.month, text(17), { color }]}>{names("names.solarMonths")[solar.month - 1]}</Line>
      </View>
      <Text allowFontScaling={false} style={[styles.solarDay, numeral(isWeakDevice ? Math.min(height * 0.5, width * 0.8) : Math.min(height * 0.31, width * 0.6)), { color }]}>{solar.day}</Text>
      {isWeakDevice ? <View style={styles.photo} /> : <Image accessible={false} source={isTet(lunar) ? pictureOfYear(TET_PICTURES[lunar.day - 1], lunar.year) : PHOTOS[toJulianDay(solar) % PHOTOS.length]} resizeMode="contain" style={styles.photo} />}
      <View style={[styles.band, { backgroundColor: color, paddingVertical: 5 * unit }]}>
        <Line style={[styles.weekday, text(18)]}>{names("names.weekdaysOther")[weekdayIndex(solar)]}</Line>
        <Line style={[styles.weekday, styles.mainWeekday, text(25)]}>{names("names.weekdays")[weekdayIndex(solar)]}</Line>
      </View>
      <View style={[styles.lunar, { padding: 10 * unit }]}>
        <View style={styles.side}>
          <Line style={[styles.strong, text(17), { color }]}>{t(lunar.isLeapMonth ? "day.lunarLeapMonth" : "day.lunarMonth", { month, length })}</Line>
          {detail(`${t("day.canChiYear")} ${formatCanChi(yearCanChi(lunar))}`)}
          {detail(`${t("day.canChiMonth")} ${formatCanChi(monthCanChi(lunar))}`)}
          {detail(`${t("day.canChiDay")} ${formatCanChi(dayCanChi(solar))}`)}
        </View>
        <View style={styles.middle}>
          <Line style={[styles.detail, text(15)]}>{t("day.lunarCalendar")}</Line>
          <Text allowFontScaling={false} style={[styles.lunarDay, numeral(76 * unit)]}>{lunar.day}</Text>
        </View>
        <View style={[styles.side, styles.termSide]}>
          <Line style={[styles.strong, text(18), { color }]}>{t("day.solarTerm")}</Line>
          <Line style={[styles.detail, styles.term, text(18)]}>{names("names.solarTerms")[term.index]}</Line>
          {term.startsToday && <Line style={[styles.detail, styles.term, text(15)]}>{t("day.termStartsToday")}</Line>}
        </View>
      </View>
      <View style={[styles.hole, { left: "28%" }]} />
      <View style={[styles.hole, { right: "28%" }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  leaf: { flex: 1, backgroundColor: COLORS.paper, borderRadius: 4, overflow: "hidden" },
  cloud: { position: "absolute", opacity: 0.35 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
  month: { fontWeight: "800", textTransform: "uppercase" },
  year: { fontWeight: "900" },
  solarDay: { fontWeight: "900", textAlign: "center", includeFontPadding: false, textShadowColor: "rgba(255, 255, 255, 0.9)", textShadowRadius: 6 },
  photo: { flex: 1, minHeight: 0, width: "100%" },
  band: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 18 },
  weekday: { fontWeight: "700", color: "#fff", textTransform: "uppercase" },
  mainWeekday: { fontWeight: "900" },
  lunar: { flexDirection: "row", alignItems: "center", gap: 6 },
  side: { flex: 1.45 },
  termSide: { flex: 1.2, alignItems: "flex-end" },
  middle: { flex: 1.1, alignItems: "center" },
  strong: { fontWeight: "800" },
  detail: { fontWeight: "600", color: COLORS.ink },
  term: { textAlign: "right" },
  lunarDay: { fontWeight: "900", color: COLORS.accent, includeFontPadding: false },
  hole: { position: "absolute", top: 5, width: 9, height: 9, borderRadius: 5, backgroundColor: "#8A6A45" },
});

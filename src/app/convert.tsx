import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../components/AppText";
import { solarToLunar } from "../../lunar";
import { Button } from "../components/Button";
import { DATE_FIELDS, NumberFields } from "../components/NumberFields";
import { Screen } from "../components/Screen";
import { SwitchRow } from "../components/SwitchRow";
import { useToday } from "../hooks/useToday";
import { formatLunar, formatSolar, t } from "../i18n";
import { convertLunarDate, isSupportedSolarDate, toIsoDate } from "../lib/calendar";

export default function ConvertScreen() {
  const today = useToday();
  const [fromLunar, setFromLunar] = useState(false);
  const [isLeapMonth, setIsLeapMonth] = useState(false);
  const [fields, setFields] = useState({ day: String(today.day), month: String(today.month), year: String(today.year) });

  const switchDirection = (nextFromLunar: boolean) => {
    const { day, month, year } = nextFromLunar ? solarToLunar(today) : today;
    setFromLunar(nextFromLunar);
    setIsLeapMonth(false);
    setFields({ day: String(day), month: String(month), year: String(year) });
  };

  const input = { day: Number(fields.day), month: Number(fields.month), year: Number(fields.year) };
  const isComplete = fields.day !== "" && fields.month !== "" && fields.year.length === 4;
  const solar = fromLunar ? convertLunarDate({ ...input, isLeapMonth }) : isSupportedSolarDate(input) ? input : null;
  const lunar = solar && solarToLunar(solar);

  return (
    <Screen hasNavigationBar title={t(fromLunar ? "convert.fromLunar" : "convert.fromSolar")}>
      <View style={styles.wrap}>
        <Button label={t("convert.fromSolar")} selected={!fromLunar} onPress={() => switchDirection(false)} />
        <Button label={t("convert.fromLunar")} selected={fromLunar} onPress={() => switchDirection(true)} />
      </View>
      <NumberFields fields={DATE_FIELDS} values={fields} onChange={setFields} />
      {fromLunar && <SwitchRow label={t("convert.leapMonth")} value={isLeapMonth} onValueChange={setIsLeapMonth} />}
      <View accessibilityLiveRegion="polite" style={styles.result}>
        {isComplete && !solar && <Text style={styles.text}>{t(fromLunar ? "convert.invalidLunar" : "convert.invalidSolar")}</Text>}
        {isComplete && solar && lunar && (
          <>
            <Text style={styles.main}>{fromLunar ? formatSolar(solar) : formatLunar(lunar)}</Text>
            <Text style={styles.text}>{fromLunar ? formatLunar(lunar) : formatSolar(solar)}</Text>
            <Text style={styles.text}>{t("date.lunarYear", { year: lunar.year })}</Text>
            <Button primary label={t("convert.openMonth")} onPress={() => router.navigate({ pathname: "/", params: { date: toIsoDate(solar), request: String(Date.now()) } })} />
            <Button label={t("convert.openDay")} onPress={() => router.navigate({ pathname: "/day", params: { date: toIsoDate(solar) } })} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  text: { fontSize: 18, color: "#333" },
  result: { gap: 12, paddingTop: 12 },
  main: { fontSize: 32, fontWeight: "700", color: "#8C1D18" },
});

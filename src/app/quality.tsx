import { useLocalSearchParams } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../components/AppText";
import appConfig from "../../app.json";
import { solarToLunar } from "../../lunar";
import { Button } from "../components/Button";
import { Screen } from "../components/Screen";
import { formatCanChi, formatLunar, formatSolar, names, t } from "../i18n";
import { parseIsoDate } from "../lib/calendar";
import { COLORS } from "../lib/colors";
import { dayQuality, dayQualityUrl, hourRange } from "../lib/dayQuality";

const TIMEOUT = 10_000;

async function openOnline(url: string): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    await fetch(url, { method: "HEAD", signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
  await openBrowserAsync(url);
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View accessible style={styles.card}>
      <Text style={styles.label}>{title}</Text>
      {children}
    </View>
  );
}

export default function QualityScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const [message, setMessage] = useState("");
  const [isOpening, setIsOpening] = useState(false);
  const solar = parseIsoDate(date ?? "");
  if (!solar) {
    return (
      <Screen hasNavigationBar title={t("quality.title")}>
        <Text style={styles.body}>{t("day.invalid")}</Text>
      </Screen>
    );
  }
  const quality = dayQuality(solar);
  const branches = names("names.branches");

  const open = async () => {
    if (isOpening) return;
    setIsOpening(true);
    setMessage(t("quality.opening"));
    try {
      await openOnline(dayQualityUrl(appConfig.expo.extra.dayQualityUrl, solar));
      setMessage("");
    } catch {
      setMessage(t("quality.offline"));
    }
    setIsOpening(false);
  };

  return (
    <Screen hasNavigationBar title={formatSolar(solar)}>
      <Text style={styles.lunar}>{formatLunar(solarToLunar(solar))}</Text>
      <Text style={styles.body}>{t("quality.disclaimer")}</Text>
      <Card title={t("quality.canChi")}>
        <Text style={styles.value}>{formatCanChi(quality.dayCanChi)}</Text>
      </Card>
      <Card title={t("quality.officer")}>
        <Text style={styles.value}>{names("names.officers")[quality.dayOfficer]}</Text>
        {quality.isMonthBoundary && <Text style={styles.body}>{t("quality.officerBoundary")}</Text>}
      </Card>
      <Card title={t("quality.conflict")}>
        <Text style={styles.value}>{branches[quality.conflictingBranch]}</Text>
      </Card>
      <Card title={t("quality.hours")}>
        {quality.auspiciousHours.map((branch) => (
          <View key={branch} style={styles.hour}>
            <Text style={styles.hourName}>{branches[branch]}</Text>
            <Text style={styles.hourRange}>{t("quality.hourRange", hourRange(branch))}</Text>
          </View>
        ))}
      </Card>
      <Button primary label={t("quality.online")} onPress={() => void open()} />
      {message !== "" && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
      <Text style={styles.body}>{t("quality.onlineNote")}</Text>
      <Text style={styles.body}>{t("quality.disclaimer")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lunar: { fontSize: 24, fontWeight: "700", color: COLORS.accent },
  card: { borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 12, padding: 14, gap: 4 },
  label: { fontSize: 18, fontWeight: "600", color: COLORS.engraved },
  value: { fontSize: 30, fontWeight: "800", color: COLORS.ink },
  body: { fontSize: 18, color: COLORS.ink },
  message: { fontSize: 18, fontWeight: "700", color: COLORS.accent },
  hour: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 12, paddingVertical: 4 },
  hourName: { fontSize: 24, fontWeight: "800", color: COLORS.ink },
  hourRange: { fontSize: 22, fontWeight: "600", color: COLORS.ink },
});

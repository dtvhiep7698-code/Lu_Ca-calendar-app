import { StyleSheet, Text } from "react-native";
import appConfig from "../../../app.json";
import { Screen } from "../../components/Screen";
import { t } from "../../i18n";

export default function SettingsScreen() {
  return (
    <Screen title={t("tabs.settings")}>
      <Text style={styles.body}>{appConfig.expo.extra.storeName}</Text>
      <Text style={styles.body}>{t("settings.version", { version: appConfig.expo.version })}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 20, color: "#333" },
});

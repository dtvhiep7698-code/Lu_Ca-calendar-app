import { reloadAppAsync } from "expo";
import { StyleSheet, Text } from "react-native";
import appConfig from "../../../app.json";
import { Choices } from "../../components/Choices";
import { Screen } from "../../components/Screen";
import { language, t } from "../../i18n";
import { saveLanguage } from "../../lib/store";

const LANGUAGES = [{ value: "vi", label: "Tiếng Việt" }, { value: "en", label: "English" }];

function changeLanguage(next: string) {
  if (next === language) return;
  saveLanguage(next);
  void reloadAppAsync();
}

export default function SettingsScreen() {
  return (
    <Screen title={t("tabs.settings")}>
      <Choices title={t("settings.language")} options={LANGUAGES} isSelected={(value) => value === language} onSelect={changeLanguage} />
      <Text style={styles.body}>{appConfig.expo.extra.storeName}</Text>
      <Text style={styles.body}>{t("settings.version", { version: appConfig.expo.version })}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 20, color: "#333" },
});

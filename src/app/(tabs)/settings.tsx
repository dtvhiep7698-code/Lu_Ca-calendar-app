import { reloadAppAsync } from "expo";
import { router } from "expo-router";
import { StyleSheet } from "react-native";
import { isLargeText, Text } from "../../components/AppText";
import appConfig from "../../../app.json";
import { Button } from "../../components/Button";
import { Choices } from "../../components/Choices";
import { Screen } from "../../components/Screen";
import { language, t } from "../../i18n";
import { isWeakDevice } from "../../lib/device";
import { openPage } from "../../lib/openPage";
import { saveSetting } from "../../lib/store";

const LANGUAGES = [{ value: "vi", label: "Tiếng Việt" }, { value: "en", label: "English" }];
const TEXT_SIZES = [{ value: "normal", label: t("settings.textSize.normal") }, { value: "large", label: t("settings.textSize.large") }];
const textSize = isLargeText ? "large" : "normal";

function changeSetting(key: "language" | "textSize", current: string, next: string) {
  if (next === current) return;
  saveSetting(key, next);
  void reloadAppAsync();
}

export default function SettingsScreen() {
  return (
    <Screen title={t("tabs.settings")}>
      <Choices title={t("settings.language")} options={LANGUAGES} isSelected={(value) => value === language} onSelect={(value) => changeSetting("language", language, value)} />
      <Choices title={t("settings.textSize")} options={TEXT_SIZES} isSelected={(value) => value === textSize} onSelect={(value) => changeSetting("textSize", textSize, value)} />
      <Button label={t("backup.title")} onPress={() => router.push("/backup")} />
      <Button label={t("settings.privacy")} onPress={() => openPage(appConfig.expo.extra.privacyUrl)} />
      {isWeakDevice && <Text style={styles.body}>{t("weakDevice.message")}</Text>}
      <Text style={styles.body}>{appConfig.expo.extra.storeName}</Text>
      <Text style={styles.body}>{t("settings.version", { version: appConfig.expo.version })}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 20, color: "#333" },
});

import { Alert, Linking } from "react-native";
import { t } from "../i18n";

export function openPage(url: string): void {
  void Linking.openURL(url).catch(() => Alert.alert(t("links.failed")));
}

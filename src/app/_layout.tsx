import { Stack } from "expo-router";
import { useEffect } from "react";
import { Alert, AppState } from "react-native";
import { StatusBar } from "expo-status-bar";
import { t } from "../i18n";
import { COLORS } from "../lib/colors";
import { isWeakDevice } from "../lib/device";
import { syncDeviceCalendar } from "../lib/deviceCalendar";
import { syncReminders } from "../lib/notifications";
import { getSetting, saveSetting } from "../lib/store";

export const unstable_settings = { initialRouteName: "(tabs)" };

export default function RootLayout() {
  useEffect(() => {
    if (isWeakDevice && !getSetting("weakDeviceNotice")) {
      Alert.alert(t("weakDevice.title"), t("weakDevice.message"), [{ text: t("weakDevice.accept"), onPress: () => saveSetting("weakDeviceNotice", "seen") }]);
    }
    void syncReminders();
    void syncDeviceCalendar();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      void syncReminders();
      void syncDeviceCalendar();
    });
    return () => subscription.remove();
  }, []);
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: COLORS.bar }, headerTintColor: COLORS.ink }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t("tabs.calendar") }} />
        <Stack.Screen name="event/[id]" options={{ title: t("event.edit") }} />
        <Stack.Screen name="holidays" options={{ title: t("holidays.title") }} />
        <Stack.Screen name="share" options={{ title: t("share.title") }} />
        <Stack.Screen name="backup" options={{ title: t("backup.title") }} />
        <Stack.Screen name="place" options={{ title: t("place.title") }} />
        <Stack.Screen name="quality" options={{ title: t("quality.title") }} />
        <Stack.Screen name="convert" options={{ title: t("convert.title") }} />
      </Stack>
    </>
  );
}

import { NativeTabs } from "expo-router/native-tabs";
import { t } from "../../i18n";
import { COLORS } from "../../lib/colors";

export default function TabLayout() {
  return (
    <NativeTabs labelVisibilityMode="labeled" backgroundColor={COLORS.bar} indicatorColor="#D9C08A" iconColor={{ default: COLORS.engraved, selected: COLORS.accent }} labelStyle={{ default: { color: COLORS.engraved }, selected: { color: COLORS.accent } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t("tabs.calendar")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="day">
        <NativeTabs.Trigger.Label>{t("tabs.day")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="doc.text.image" md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="memorials">
        <NativeTabs.Trigger.Label>{t("tabs.memorials")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="list.bullet" md="event_note" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="utilities">
        <NativeTabs.Trigger.Label>{t("tabs.utilities")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2" md="widgets" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t("tabs.settings")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gear" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

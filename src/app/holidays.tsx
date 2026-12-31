import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Screen } from "../components/Screen";
import { SwitchRow } from "../components/SwitchRow";
import { useToday } from "../hooks/useToday";
import { formatNext, t } from "../i18n";
import { COLORS } from "../lib/colors";
import { HOLIDAYS, nextHoliday } from "../lib/events";
import { syncReminders } from "../lib/notifications";
import { listDisabledHolidays, setHolidayEnabled } from "../lib/store";

export default function HolidaysScreen() {
  const today = useToday();
  const [disabled, setDisabled] = useState(listDisabledHolidays);

  const toggle = (id: string, isEnabled: boolean) => {
    setHolidayEnabled(id, isEnabled);
    setDisabled(listDisabledHolidays());
    void syncReminders();
  };

  return (
    <Screen hasNavigationBar title={t("holidays.title")}>
      {HOLIDAYS.map((holiday) => (
        <View key={holiday.id} style={styles.card}>
          <SwitchRow
            label={t(`holiday.${holiday.id}`)}
            detail={formatNext(nextHoliday(holiday, today), today)}
            value={!disabled.includes(holiday.id)}
            onValueChange={(isEnabled) => toggle(holiday.id, isEnabled)}
          />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 12, padding: 14 },
});

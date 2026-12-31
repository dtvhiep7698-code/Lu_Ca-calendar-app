import { useState } from "react";
import { StyleSheet } from "react-native";
import { Text } from "../components/AppText";
import { Button } from "../components/Button";
import { Screen } from "../components/Screen";
import { t } from "../i18n";
import { MAX_BACKUP_SIZE, parseBackup, planRestore, serializeBackup, type RestorePlan } from "../lib/backup";
import { toIsoDate, toSolarDate } from "../lib/calendar";
import { COLORS } from "../lib/colors";
import { syncDeviceCalendar } from "../lib/deviceCalendar";
import { HOLIDAYS } from "../lib/events";
import { readPickedFile, sendJsonFile } from "../lib/files";
import { enableNotifications, syncReminders } from "../lib/notifications";
import { readBackup, restoreBackup } from "../lib/store";

const listTitles = (events: { title: string }[]) => events.map(({ title }) => title).join("; ");

function describePlan({ added, updated, notes, keptNotes, disabledHolidays }: RestorePlan): string[] {
  const noteCount = Object.keys(notes).length;
  const holidays = HOLIDAYS.filter(({ id }) => disabledHolidays.includes(id)).map(({ id }) => t(`holiday.${id}`)).join("; ");
  return [
    added.length > 0 && t("backup.added", { count: added.length, titles: listTitles(added) }),
    updated.length > 0 && t("backup.updated", { count: updated.length, titles: listTitles(updated) }),
    noteCount > 0 && t("backup.notes", { count: noteCount }),
    keptNotes > 0 && t("backup.keptNotes", { count: keptNotes }),
    holidays !== "" && t("backup.holidays", { titles: holidays }),
  ].filter((line): line is string => line !== false);
}

export default function BackupScreen() {
  const [current, setCurrent] = useState(readBackup);
  const [plan, setPlan] = useState<RestorePlan | null>(null);
  const [message, setMessage] = useState("");
  const noteCount = Object.keys(current.notes).length;
  const isEmpty = current.events.length === 0 && noteCount === 0 && current.disabledHolidays.length === 0;
  const hasChanges = plan !== null && plan.added.length + plan.updated.length + Object.keys(plan.notes).length + plan.disabledHolidays.length > 0;

  const save = async () => {
    setMessage("");
    try {
      await sendJsonFile(`Lu_Ca-sao-luu-${toIsoDate(toSolarDate(new Date()))}.json`, serializeBackup(readBackup()), t("backup.save"));
    } catch {
      setMessage(t("backup.saveFailed"));
    }
  };

  const choose = async () => {
    setMessage("");
    try {
      const text = await readPickedFile(MAX_BACKUP_SIZE);
      if (text === null) return;
      const backup = parseBackup(text);
      if (backup) setPlan(planRestore(backup, readBackup()));
      else setMessage(t("backup.invalid"));
    } catch {
      setMessage(t("backup.invalid"));
    }
  };

  const restore = (accepted: RestorePlan) => {
    try {
      restoreBackup(accepted);
    } catch {
      setMessage(t("share.importFailed"));
      return;
    }
    setPlan(null);
    setCurrent(readBackup());
    setMessage(t("backup.restored"));
    void syncReminders();
    void syncDeviceCalendar();
    void enableNotifications({ canOpenSettings: false });
  };

  return (
    <Screen hasNavigationBar title={t("backup.title")}>
      {message !== "" && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
      {plan ? (
        <>
          <Text accessibilityRole="header" style={styles.heading}>{t("backup.preview")}</Text>
          {describePlan(plan).map((line) => <Text key={line} style={styles.body}>{line}</Text>)}
          {hasChanges ? <Button primary label={t("backup.restore")} onPress={() => restore(plan)} /> : <Text style={styles.body}>{t("backup.upToDate")}</Text>}
          <Button label={t(hasChanges ? "event.cancel" : "share.close")} onPress={() => setPlan(null)} />
        </>
      ) : (
        <>
          <Text accessibilityRole="header" style={styles.heading}>{t("backup.saveTitle")}</Text>
          <Text style={styles.body}>{isEmpty ? t("backup.empty") : t("backup.saveHint", { events: current.events.length, notes: noteCount })}</Text>
          {!isEmpty && <Button primary label={t("backup.save")} onPress={() => void save()} />}
          <Text accessibilityRole="header" style={styles.heading}>{t("backup.restoreTitle")}</Text>
          <Text style={styles.body}>{t("backup.restoreHint")}</Text>
          <Button label={t("backup.choose")} onPress={() => void choose()} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 23, fontWeight: "700", color: COLORS.ink, marginTop: 8 },
  body: { fontSize: 18, color: COLORS.ink },
  message: { fontSize: 20, fontWeight: "700", color: COLORS.accent },
});

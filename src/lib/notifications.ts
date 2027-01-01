import * as Notifications from "expo-notifications";
import { Linking } from "react-native";
import { formatReminder, t } from "../i18n";
import { DEFAULT_OFFSETS, HOLIDAYS, holidayDates, nextOccurrences } from "./events";
import { planReminders, type ReminderSource } from "./reminders";
import { listDisabledHolidays, listEvents } from "./store";

const CHANNEL_ID = "reminders";
const HOLIDAY_REMINDER_TIME = "08:00";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export function reminderSources(): ReminderSource[] {
  const disabled = listDisabledHolidays();
  return [
    ...listEvents().map((event) => ({
      id: event.id,
      title: event.title,
      offsets: event.reminderOffsets,
      time: event.reminderTime,
      nextDates: nextOccurrences.bind(null, event),
    })),
    ...HOLIDAYS.filter(({ id }) => !disabled.includes(id)).map((holiday) => ({
      id: holiday.id,
      title: t(`holiday.${holiday.id}`),
      offsets: DEFAULT_OFFSETS.yearly,
      time: HOLIDAY_REMINDER_TIME,
      nextDates: holidayDates.bind(null, holiday),
    })),
  ];
}

let lastScheduled = "";

async function replaceReminders(): Promise<void> {
  if (!(await hasNotificationPermission())) return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name: t("notification.channel"), importance: Notifications.AndroidImportance.HIGH });
  const reminders = planReminders(reminderSources(), new Date());
  const planned = JSON.stringify(reminders);
  if (planned === lastScheduled) return;
  lastScheduled = "";
  const plannedIds = new Set(reminders.map(({ id }) => id));
  for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!plannedIds.has(identifier)) await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: { ...formatReminder(reminder), sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.fireAt, channelId: CHANNEL_ID },
    });
  }
  lastScheduled = planned;
}

let lastSync = Promise.resolve();

export function syncReminders(): Promise<void> {
  lastSync = lastSync.then(replaceReminders).catch((error) => console.error("Could not schedule reminders", error));
  return lastSync;
}

export async function hasNotificationPermission(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function enableNotifications({ canOpenSettings }: { canOpenSettings: boolean }): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name: t("notification.channel"), importance: Notifications.AndroidImportance.HIGH });
  const before = await Notifications.getPermissionsAsync();
  if (!before.granted && !before.canAskAgain && canOpenSettings) await Linking.openSettings();
  const { granted } = before.granted || !before.canAskAgain ? before : await Notifications.requestPermissionsAsync();
  if (granted) await syncReminders();
  return granted;
}

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "../../components/AppText";
import { Button } from "../../components/Button";
import { Choices } from "../../components/Choices";
import { DeviceCalendar } from "../../components/DeviceCalendar";
import { DATE_FIELDS, DAY_FIELD, MONTH_FIELD, NumberFields } from "../../components/NumberFields";
import { Screen } from "../../components/Screen";
import { SwitchRow } from "../../components/SwitchRow";
import { useToday } from "../../hooks/useToday";
import { formatLunar, formatOffset, formatNext, t } from "../../i18n";
import { COLORS } from "../../lib/colors";
import { syncDeviceCalendar } from "../../lib/deviceCalendar";
import { emptyForm, formFromEvent, formOptions, mourningPeriodEnd, readDate, readForm, type EventForm, type FormError } from "../../lib/eventForm";
import { DEFAULT_OFFSETS, nextOccurrences } from "../../lib/events";
import { enableNotifications, syncReminders } from "../../lib/notifications";
import { deleteEvent, getEvent, saveEvent } from "../../lib/store";

const KINDS = ["memorial", "birthday", "custom"] as const;
const RECURRENCES = ["yearly", "monthly", "daily"] as const;
const DATE_MODES = ["solar", "lunar"] as const;
const LEAP_RULES = ["regular", "leap", "both"] as const;
const OFFSETS = [30, 14, 7, 3, 1, 0];
const OPTION_TIME_ZONES = [7, 8];
const FIRST_VERIFIED_YEAR = 1921;

function TextField({ label, value, placeholder, multiline, onChangeText }: { label: string; value: string; placeholder?: string; multiline?: boolean; onChangeText: (value: string) => void }) {
  return (
    <View style={styles.group}>
      <Text style={styles.heading}>{label}</Text>
      <TextInput accessibilityLabel={label} value={value} placeholder={placeholder} placeholderTextColor="#6B6B6B" multiline={multiline} onChangeText={onChangeText} style={styles.input} />
    </View>
  );
}

function OriginalDate({ form, update }: { form: EventForm; update: (changes: Partial<EventForm>) => void }) {
  const options = formOptions(form);
  const chosen = options.length === 1 ? options[0] : options[form.optionIndex ?? -1];
  const solar = readDate(form.solar);
  return (
    <View style={styles.group}>
      <Text style={styles.heading}>{t(`event.solar.${form.kind}`)}</Text>
      <NumberFields fields={DATE_FIELDS} values={form.solar} onChange={(value) => update({ solar: value, optionIndex: null })} />
      {form.kind === "memorial" && (
        <SwitchRow label={t("event.afterElevenPm")} value={form.afterElevenPm} onValueChange={(value) => update({ afterElevenPm: value, optionIndex: null })} />
      )}
      {options.length === 1 && <Text style={styles.lunar}>{t("event.lunarResult", { date: formatLunar(options[0]) })}</Text>}
      {options.length === 2 && (
        <Choices
          title={t("event.optionPrompt")}
          options={options.map((option, index) => ({ value: index, label: t("event.option", { date: formatLunar(option), zone: OPTION_TIME_ZONES[index] }) }))}
          isSelected={(index) => form.optionIndex === index}
          onSelect={(index) => update({ optionIndex: index })}
        />
      )}
      {chosen?.isLeapMonth && <Text style={styles.text}>{t("event.leapDeath")}</Text>}
      {solar && solar.year < FIRST_VERIFIED_YEAR && <Text style={styles.text}>{t("event.verifyOldDate")}</Text>}
    </View>
  );
}

function LeapRuleHelp() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.group}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => setIsOpen(!isOpen)} style={styles.helpToggle}>
        <Text style={styles.helpLabel}>{`${isOpen ? "▾" : "▸"} ${t("event.leapHelp")}`}</Text>
      </Pressable>
      {isOpen && (
        <View style={styles.help}>
          <Text style={styles.text}>{t("event.leapHelp.intro")}</Text>
          {LEAP_RULES.map((rule) => (
            <Text key={rule} style={styles.text}>
              <Text style={styles.strong}>{`${t(`event.leapRule.${rule}`)}: `}</Text>
              {t(`event.leapHelp.${rule}`)}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = useToday();
  const [existing] = useState(() => (id === "new" ? null : getEvent(id)));
  const [form, setForm] = useState(() => (existing ? formFromEvent(existing) : emptyForm()));
  const [error, setError] = useState<FormError | null>(null);

  if (id !== "new" && !existing) return <Screen hasNavigationBar title={t("event.edit")}><Text style={styles.text}>{t("event.missing")}</Text></Screen>;

  const update = (changes: Partial<EventForm>) => {
    setForm((current) => ({ ...current, ...changes }));
    setError(null);
  };
  const setRecurrence = (recurrence: EventForm["recurrence"]) => ({ recurrence, reminderOffsets: DEFAULT_OFFSETS[recurrence] });
  const result = readForm(form);
  const preview = typeof result === "string" ? null : nextOccurrences({ ...result, id: "", updatedAt: "" }, today, 1).at(0);

  const save = () => {
    if (typeof result === "string") return setError(result);
    saveEvent(result, existing?.id ?? null);
    void syncDeviceCalendar();
    void enableNotifications({ canOpenSettings: false });
    router.back();
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert(t("event.deleteTitle"), t("event.deleteMessage", { title: existing.title }), [
      { text: t("event.cancel"), style: "cancel" },
      {
        text: t("event.confirmDelete"),
        style: "destructive",
        onPress: () => {
          deleteEvent(existing.id);
          void syncDeviceCalendar();
          void syncReminders();
          router.back();
        },
      },
    ]);
  };

  const toggleOffset = (offset: number) => {
    const offsets = form.reminderOffsets.includes(offset) ? form.reminderOffsets.filter((item) => item !== offset) : [...form.reminderOffsets, offset];
    update({ reminderOffsets: offsets.sort((a, b) => b - a) });
  };

  const startDate = readDate(form.start);
  const title = t(existing ? "event.edit" : "event.new");
  const isYearly = form.recurrence === "yearly";
  const isDayThirty = form.recurrence !== "daily" && typeof result !== "string" && result.lunarDay === 30;

  return (
    <Screen hasNavigationBar title={title}>
      <Stack.Screen options={{ title }} />
      <Choices
        title={t("event.kind")}
        options={KINDS.map((kind) => ({ value: kind, label: t(`event.kind.${kind}`) }))}
        isSelected={(kind) => form.kind === kind}
        onSelect={(kind) => update({ kind, afterElevenPm: false, optionIndex: null, ...(kind !== "custom" && !isYearly && setRecurrence("yearly")) })}
      />
      <TextField label={t("event.name")} value={form.title} placeholder={t("event.nameHint")} onChangeText={(value) => update({ title: value })} />
      {form.kind !== "custom" && (
        <>
          <TextField label={t("event.personName")} value={form.personName} onChangeText={(value) => update({ personName: value })} />
          <TextField label={t("event.relationship")} value={form.relationship} onChangeText={(value) => update({ relationship: value })} />
        </>
      )}
      {form.kind === "custom" && (
        <Choices
          title={t("event.recurrence")}
          options={RECURRENCES.map((recurrence) => ({ value: recurrence, label: t(`event.recurrence.${recurrence}`) }))}
          isSelected={(recurrence) => form.recurrence === recurrence}
          onSelect={(recurrence) => recurrence !== form.recurrence && update(setRecurrence(recurrence))}
        />
      )}
      {isYearly && (
        <Choices
          title={t("event.dateMode")}
          options={DATE_MODES.map((mode) => ({ value: mode, label: t(`event.dateMode.${mode}`) }))}
          isSelected={(mode) => form.dateMode === mode}
          onSelect={(dateMode) => update({ dateMode })}
        />
      )}
      {isYearly && form.dateMode === "solar" && <OriginalDate form={form} update={update} />}
      {isYearly && form.dateMode === "lunar" && (
        <View style={styles.group}>
          <Text style={styles.heading}>{t("event.lunarDate")}</Text>
          <NumberFields fields={[DAY_FIELD, MONTH_FIELD]} values={form.lunar} onChange={(lunar) => update({ lunar })} />
        </View>
      )}
      {form.recurrence === "monthly" && (
        <NumberFields fields={[{ ...DAY_FIELD, label: t("event.lunarDay") }]} values={form.lunar} onChange={({ day }) => update({ lunar: { ...form.lunar, day } })} />
      )}
      {form.recurrence === "daily" && (
        <View style={styles.group}>
          <Text style={styles.heading}>{t("event.start")}</Text>
          <NumberFields fields={DATE_FIELDS} values={form.start} onChange={(start) => update({ start })} />
          {startDate && <Button label={t("event.fill49Days")} onPress={() => update({ end: mourningPeriodEnd(startDate) })} />}
          <Text style={styles.heading}>{t("event.end")}</Text>
          <NumberFields fields={DATE_FIELDS} values={form.end} onChange={(end) => update({ end })} />
        </View>
      )}
      {isDayThirty && <Text style={styles.text}>{t("event.shortMonth")}</Text>}
      {isYearly && (
        <>
          <Choices
            title={t("event.leapRule")}
            options={LEAP_RULES.map((rule) => ({ value: rule, label: t(`event.leapRule.${rule}`) }))}
            isSelected={(rule) => form.leapRule === rule}
            onSelect={(leapRule) => update({ leapRule })}
          />
          <LeapRuleHelp />
        </>
      )}
      {form.recurrence !== "daily" && (
        <Choices
          title={t("event.reminders")}
          options={OFFSETS.map((days) => ({ value: days, label: formatOffset(days) }))}
          isSelected={(days) => form.reminderOffsets.includes(days)}
          onSelect={toggleOffset}
        />
      )}
      <View style={styles.group}>
        <Text style={styles.heading}>{t("event.reminderTime")}</Text>
        <NumberFields
          fields={[{ key: "hour", label: t("event.hour"), maxLength: 2 }, { key: "minute", label: t("event.minute"), maxLength: 2 }]}
          values={form.reminderTime}
          onChange={(reminderTime) => update({ reminderTime })}
        />
      </View>
      <TextField label={t("event.note")} value={form.note} multiline onChangeText={(value) => update({ note: value })} />
      {typeof result !== "string" && <Text style={styles.lunar}>{t("event.next", { date: formatNext(preview ?? undefined, today) })}</Text>}
      {error && <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.error}>{t(`event.error.${error}`)}</Text>}
      <Button primary label={t("event.save")} onPress={save} />
      {existing?.recurrence === "yearly" && <DeviceCalendar event={existing} />}
      {existing && <Button label={t("event.delete")} onPress={confirmDelete} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  helpToggle: { minHeight: 48, justifyContent: "center" },
  helpLabel: { fontSize: 18, fontWeight: "700", color: COLORS.accent },
  help: { gap: 10, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper },
  strong: { fontWeight: "800" },
  group: { gap: 8 },
  heading: { fontSize: 18, fontWeight: "600", color: "#111" },
  text: { fontSize: 18, color: "#333" },
  lunar: { fontSize: 20, fontWeight: "700", color: "#8C1D18" },
  error: { fontSize: 18, fontWeight: "700", color: "#8C1D18", borderWidth: 2, borderColor: "#8C1D18", borderRadius: 10, padding: 12, backgroundColor: COLORS.paper },
  input: { minHeight: 48, borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 20, color: "#111" },
});

import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "../../components/AppText";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { DayNote } from "../../components/DayNote";
import { LeafPager } from "../../components/LeafPager";
import { WoodBackground } from "../../components/WoodBackground";
import { useToday } from "../../hooks/useToday";
import { t } from "../../i18n";
import { parseIsoDate, toIsoDate } from "../../lib/calendar";
import { COLORS } from "../../lib/colors";
import { eventTitles } from "../../lib/events";
import { reminderSources } from "../../lib/notifications";

const MARGIN = 16;
const LEAF_GAP = 24;
const MIN_LEAF_HEIGHT = 340;

export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const { width } = useWindowDimensions();
  const [viewHeight, setViewHeight] = useState(0);
  const [{ sources, visit }, setMarks] = useState(() => ({ sources: reminderSources(), visit: 0 }));
  useFocusEffect(useCallback(() => setMarks((marks) => ({ sources: reminderSources(), visit: marks.visit + 1 })), []));
  const { top } = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", () => scroll.current?.scrollToEnd());
    return () => subscription.remove();
  }, []);
  const today = useToday();
  const solar = date ? parseIsoDate(date) : today;
  const isoDate = solar && toIsoDate(solar);
  const leafHeight = Math.max(MIN_LEAF_HEIGHT, viewHeight - LEAF_GAP);

  return (
    <WoodBackground>
      <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
        <View style={styles.screen} onLayout={({ nativeEvent }) => !Keyboard.isVisible() && setViewHeight(nativeEvent.layout.height)}>
          <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} style={styles.screen}>
            <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              {solar && isoDate && viewHeight > 0 && (
                <>
                  <LeafPager solar={solar} width={width - 2 * MARGIN} height={leafHeight} onChange={(next) => router.setParams({ date: toIsoDate(next) })} />
                  <Button primary label={t("quality.open")} onPress={() => router.push({ pathname: "/quality", params: { date: isoDate } })} />
                  <DayNote key={`${isoDate} ${visit}`} date={isoDate} events={eventTitles(sources, solar, solar)[isoDate] ?? []} />
                </>
              )}
              {!solar && <Text style={styles.invalid}>{t("day.invalid")}</Text>}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: MARGIN, paddingTop: 8, paddingBottom: 20, gap: 18 },
  invalid: { fontSize: 20, color: COLORS.ink },
});

import { useLayoutEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { fromJulianDay, solarToLunar, toJulianDay, type SolarDate } from "../../lunar";
import { formatLunar, formatSolar, t } from "../i18n";
import { isSupportedSolarDate } from "../lib/calendar";
import { DayLeaf } from "./DayLeaf";

const TURN_DURATION = 320;
const TURN_VELOCITY = 500;

function TurningLeaf({ julianDay, position, width, height }: { julianDay: number; position: SharedValue<number>; width: number; height: number }) {
  const leafStyle = useAnimatedStyle(() => {
    const turned = Math.min(1, Math.max(0, position.value - julianDay));
    return { opacity: turned === 1 ? 0 : 1, transform: [{ perspective: 3 * width }, { rotateY: `${-90 * turned}deg` }] };
  });
  const shadeStyle = useAnimatedStyle(() => ({ opacity: 0.35 * Math.min(1, Math.abs(position.value - julianDay)) }));
  return (
    <Animated.View style={[styles.leaf, { zIndex: -julianDay }, leafStyle]}>
      <DayLeaf solar={fromJulianDay(julianDay)} width={width} height={height} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.shade, shadeStyle]} />
    </Animated.View>
  );
}

export function LeafPager({ solar, width, height, onChange }: { solar: SolarDate; width: number; height: number; onChange: (date: SolarDate) => void }) {
  const julianDay = toJulianDay(solar);
  const position = useSharedValue(julianDay);
  const start = useSharedValue(julianDay);
  const shown = useRef(julianDay);
  const canTurn = (day: number) => isSupportedSolarDate(fromJulianDay(day));
  const first = canTurn(julianDay - 1) ? julianDay - 1 : julianDay;
  const last = canTurn(julianDay + 1) ? julianDay + 1 : julianDay;

  useLayoutEffect(() => {
    if (shown.current === julianDay) return;
    shown.current = julianDay;
    position.value = julianDay;
  }, [julianDay, position]);

  const commit = (day: number) => {
    shown.current = day;
    onChange(fromJulianDay(day));
  };

  const turn = (step: number) => {
    const target = julianDay + step;
    if (target < first || target > last) return;
    position.value = withTiming(target, { duration: TURN_DURATION });
    commit(target);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-16, 16])
    .onStart(() => {
      start.value = position.value;
    })
    .onUpdate(({ translationX }) => {
      position.value = Math.min(last, Math.max(first, start.value - translationX / width));
    })
    .onEnd(({ velocityX }) => {
      const moved = position.value - julianDay;
      const isNext = velocityX < -TURN_VELOCITY || (moved > 0.35 && velocityX < TURN_VELOCITY);
      const isPrevious = velocityX > TURN_VELOCITY || (moved < -0.35 && velocityX > -TURN_VELOCITY);
      const target = Math.min(last, Math.max(first, julianDay + (isNext ? 1 : isPrevious ? -1 : 0)));
      position.value = withTiming(target, { duration: TURN_DURATION });
      if (target !== julianDay) scheduleOnRN(commit, target);
    });

  return (
    <GestureHandlerRootView style={{ width, height }}>
      <View style={[styles.sheet, styles.lastSheet]} />
      <View style={[styles.sheet, styles.nextSheet]} />
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLiveRegion="polite"
          accessibilityLabel={`${formatSolar(solar)}. ${formatLunar(solarToLunar(solar))}`}
          accessibilityActions={[{ name: "increment", label: t("day.next") }, { name: "decrement", label: t("day.previous") }]}
          onAccessibilityAction={({ nativeEvent }) => turn(nativeEvent.actionName === "increment" ? 1 : -1)}
          style={styles.pages}
        >
          {[...new Set([first, julianDay, last])].map((day) => (
            <TurningLeaf key={day} julianDay={day} position={position} width={width} height={height} />
          ))}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1 },
  leaf: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, transformOrigin: "left center" },
  shade: { backgroundColor: "#2B1A0E", borderRadius: 4 },
  sheet: { position: "absolute", borderRadius: 4, borderWidth: 1, borderColor: "#D9C9A3", backgroundColor: "#F4EBD3" },
  nextSheet: { top: 3, bottom: -3, left: 2, right: -2 },
  lastSheet: { top: 6, bottom: -6, left: 4, right: -4, boxShadow: "0 8px 16px rgba(60, 35, 10, 0.55)" },
});

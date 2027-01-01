import { memo, useLayoutEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { fromJulianDay, solarToLunar, toJulianDay, type SolarDate } from "../../lunar";
import { formatLunar, formatSolar, t } from "../i18n";
import { isSupportedSolarDate } from "../lib/calendar";
import { DayLeaf } from "./DayLeaf";

const TURN_DURATION = 520;
const TURN_VELOCITY = 500;
const FOLD_ANGLE = (40 * Math.PI) / 180;
const EASING = Easing.out(Easing.cubic);

const TurningLeaf = memo(function TurningLeaf({ julianDay, position, width, height }: { julianDay: number; position: SharedValue<number>; width: number; height: number }) {
  const reach = Math.hypot(width, height);
  const fold = useDerivedValue(() => {
    const turned = Math.min(1, Math.max(0, position.value - julianDay));
    const angle = turned === 0 ? 0 : FOLD_ANGLE * (1 - turned);
    const distance = (width * Math.sin(angle) + height * Math.cos(angle)) * (1 - turned);
    return { turned, angle, distance, x: distance * Math.sin(angle), y: distance * Math.cos(angle) };
  });
  const visibleStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, 8 * (1 - fold.value.turned)) }));
  const foldedStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, 12 * fold.value.turned) }));
  const alongFold = useAnimatedStyle(() => ({ transform: [{ translateX: fold.value.x }, { translateY: fold.value.y }, { rotate: `${-fold.value.angle}rad` }] }));
  const frontStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -fold.value.distance }, { rotate: `${fold.value.angle}rad` }] }));
  const backStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, 12 * fold.value.turned), transform: [{ scaleY: -1 }, { translateY: -fold.value.distance }, { rotate: `${fold.value.angle}rad` }] }));
  const page = { width, height };
  const strip = { left: -reach, width: 2 * reach };
  return (
    <Animated.View style={[styles.leaf, { zIndex: -julianDay }, visibleStyle]}>
      <Animated.View style={[styles.under, foldedStyle]}>
        <Animated.View style={[styles.strip, styles.castShadow, strip, alongFold]} />
      </Animated.View>
      <Animated.View style={[styles.kept, { left: -reach, top: -reach, width: 2 * reach, height: reach }, alongFold]}>
        <Animated.View renderToHardwareTextureAndroid style={[styles.sheetSide, { left: reach, top: reach }, page, frontStyle]}>
          <DayLeaf solar={fromJulianDay(julianDay)} width={width} height={height} />
        </Animated.View>
        <Animated.View renderToHardwareTextureAndroid style={[styles.sheetSide, styles.back, { left: reach, top: reach }, page, backStyle]}>
          <Animated.View style={[styles.strip, styles.curl, strip, alongFold]} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
});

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
    position.value = withTiming(target, { duration: TURN_DURATION, easing: EASING });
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
      position.value = withTiming(target, { duration: TURN_DURATION, easing: EASING });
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
  leaf: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, pointerEvents: "none" },
  under: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden", borderRadius: 4 },
  kept: { position: "absolute", overflow: "hidden", transformOrigin: "50% 100%" },
  sheetSide: { position: "absolute", transformOrigin: "0% 0%" },
  back: { overflow: "hidden", borderRadius: 4, backgroundColor: "#F7F0DE", boxShadow: "0 0 18px rgba(43, 26, 14, 0.55)" },
  strip: { position: "absolute", top: 0, transformOrigin: "50% 0%" },
  castShadow: { height: 90, backgroundImage: "linear-gradient(to bottom, rgba(43, 26, 14, 0.5), rgba(43, 26, 14, 0))" },
  curl: { height: 130, backgroundImage: "linear-gradient(to bottom, rgba(43, 26, 14, 0.38), rgba(255, 255, 255, 0.85) 35%, rgba(43, 26, 14, 0.14) 70%, rgba(43, 26, 14, 0))" },
  sheet: { position: "absolute", borderRadius: 4, borderWidth: 1, borderColor: "#D9C9A3", backgroundColor: "#F4EBD3" },
  nextSheet: { top: 3, bottom: -3, left: 2, right: -2 },
  lastSheet: { top: 6, bottom: -6, left: 4, right: -4, boxShadow: "0 8px 16px rgba(60, 35, 10, 0.55)" },
});

import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Text } from "./AppText";
import { useWeather } from "../hooks/useWeather";
import { t } from "../i18n";
import { COLORS } from "../lib/colors";
import { locate } from "../lib/location";
import { savePlace } from "../lib/store";
import { weatherIcon } from "../lib/weather";

const MAX_FONT_SCALE = 1.4;

export function WeatherButton() {
  const { place, weather, refresh } = useWeather();
  const [isLocating, setIsLocating] = useState(false);

  const locateMe = async () => {
    setIsLocating(true);
    const found = await locate({ canAsk: true });
    setIsLocating(false);
    if (!found) return router.push("/place");
    savePlace(found);
    refresh();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={weather && place ? t("weather.spoken", { place: place.name, temperature: weather.temperature, condition: t(`weather.${weather.condition}`) }) : undefined}
      disabled={isLocating}
      onPress={() => (place ? router.navigate("/utilities") : void locateMe())}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} style={styles.place}>{place?.name ?? t("weather.title")}</Text>
      <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} style={styles.temperature}>
        {isLocating ? t("weather.locating") : weather ? `${weatherIcon(weather)} ${weather.temperature}°` : place ? "…" : t("weather.tap")}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexShrink: 1, minWidth: 110, minHeight: 52, justifyContent: "center", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper },
  pressed: { opacity: 0.6 },
  place: { fontSize: 15, fontWeight: "600", color: COLORS.engraved },
  temperature: { fontSize: 19, fontWeight: "700", color: COLORS.ink },
});

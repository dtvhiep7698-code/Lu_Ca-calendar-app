import { router } from "expo-router";
import { useState } from "react";
import { Keyboard, Pressable, StyleSheet } from "react-native";
import { Text, TextInput } from "../components/AppText";
import { Button } from "../components/Button";
import { Choices } from "../components/Choices";
import { Screen } from "../components/Screen";
import { language, t } from "../i18n";
import { COLORS } from "../lib/colors";
import { locate } from "../lib/location";
import { savePlace } from "../lib/store";
import { COMMON_PLACES, searchPlaces, type Place } from "../lib/weather";

export default function PlaceScreen() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [message, setMessage] = useState("");

  const select = (place: Place) => {
    savePlace(place);
    router.back();
  };

  const locateMe = async () => {
    setMessage(t("weather.locating"));
    const place = await locate({ canAsk: true });
    if (place) select(place);
    else setMessage(t("place.locationFailed"));
  };

  const search = async () => {
    const name = query.trim();
    if (name.length < 2) return;
    Keyboard.dismiss();
    setResults([]);
    setMessage(t("place.searching"));
    try {
      const places = await searchPlaces(name, language);
      setResults(places);
      setMessage(places.length === 0 ? t("place.none") : "");
    } catch {
      setMessage(t("weather.failed"));
    }
  };

  return (
    <Screen hasNavigationBar title={t("place.title")}>
      <Button primary label={t("place.useLocation")} onPress={() => void locateMe()} />
      <Text style={styles.body}>{t("place.common")}</Text>
      <Choices options={COMMON_PLACES.map(({ name }) => ({ value: name, label: name }))} isSelected={() => false} onSelect={(name) => select(COMMON_PLACES.find((place) => place.name === name)!)} />
      <Text style={styles.body}>{t("place.other")}</Text>
      <TextInput
        accessibilityLabel={t("place.other")}
        placeholder={t("place.hint")}
        placeholderTextColor="#6B5A3A"
        returnKeyType="search"
        maxLength={60}
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={() => void search()}
        style={styles.input}
      />
      <Button primary label={t("place.search")} onPress={() => void search()} />
      {message !== "" && <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text>}
      {results.map((place) => (
        <Pressable key={`${place.latitude},${place.longitude}`} accessibilityRole="button" onPress={() => select(place)} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
          <Text style={styles.name}>{place.name}</Text>
          {place.region !== "" && <Text style={styles.body}>{place.region}</Text>}
        </Pressable>
      ))}
      <Text style={styles.body}>{t("place.privacy")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 18, color: COLORS.ink },
  input: { minHeight: 52, borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 10, paddingHorizontal: 12, fontSize: 20, color: COLORS.ink },
  result: { borderWidth: 1, borderColor: COLORS.engraved, backgroundColor: COLORS.paper, borderRadius: 12, padding: 14 },
  pressed: { backgroundColor: COLORS.window },
  name: { fontSize: 21, fontWeight: "700", color: COLORS.ink },
});

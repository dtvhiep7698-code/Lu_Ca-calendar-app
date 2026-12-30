import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { getSavedWeather, saveWeather } from "../lib/store";
import { EXPIRES_AFTER, fetchWeather, REFRESH_AFTER, type Place, type Weather } from "../lib/weather";

type State = { place: Place | null; weather: Weather | null; hasFailed: boolean };

function readSaved(): State {
  const { place, weather } = getSavedWeather();
  return { place, weather: weather && Date.now() - weather.fetchedAt < EXPIRES_AFTER ? weather : null, hasFailed: false };
}

export function useWeather(): State & { refresh: () => void } {
  const [state, setState] = useState(readSaved);

  const refresh = useCallback(() => {
    const saved = readSaved();
    setState(saved);
    const { place, weather } = saved;
    if (!place || (weather && Date.now() - weather.fetchedAt < REFRESH_AFTER)) return;
    fetchWeather(place).then(
      (next) => {
        saveWeather(place, next);
        setState(readSaved());
      },
      () => setState({ ...readSaved(), hasFailed: true }),
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
      const subscription = AppState.addEventListener("change", (status) => {
        if (status === "active") refresh();
      });
      return () => subscription.remove();
    }, [refresh]),
  );

  return { ...state, refresh };
}

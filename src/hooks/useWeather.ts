import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { locate } from "../lib/location";
import { getSavedWeather, replacePlace, savePlace, saveWeather } from "../lib/store";
import { EXPIRES_AFTER, fetchWeather, REFRESH_AFTER, type Place, type Weather } from "../lib/weather";

let firstLocation: Promise<Place | null> | null = null;

function findFirstPlace(): Promise<Place | null> {
  firstLocation ??= locate({ canAsk: false }).finally(() => {
    firstLocation = null;
  });
  return firstLocation;
}

type State = { place: Place | null; weather: Weather | null; hasFailed: boolean };

function readSaved(): State {
  const { place, weather } = getSavedWeather();
  return { place, weather: weather && Date.now() - weather.fetchedAt < EXPIRES_AFTER ? weather : null, hasFailed: false };
}

async function updatePlace(place: Place): Promise<Place> {
  const next = place.isAutomatic ? await locate({ canAsk: false }) : null;
  if (!next || JSON.stringify(next) === JSON.stringify(place)) return place;
  replacePlace(place, next);
  return next;
}

export function useWeather(): State & { refresh: () => void } {
  const [state, setState] = useState(readSaved);

  const refresh = useCallback(() => {
    const saved = readSaved();
    setState(saved);
    const { place, weather } = saved;
    if (!place) {
      void findFirstPlace().then((found) => {
        if (!found || getSavedWeather().place) return;
        savePlace(found);
        refresh();
      });
      return;
    }
    if (weather && Date.now() - weather.fetchedAt < REFRESH_AFTER) return;
    updatePlace(place)
      .then(async (current) => saveWeather(current, await fetchWeather(current)))
      .then(
        () => setState(readSaved()),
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

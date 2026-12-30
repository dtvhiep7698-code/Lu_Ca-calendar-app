import { useEffect, useState } from "react";
import { AppState } from "react-native";
import type { SolarDate } from "../../lunar";
import { toIsoDate, toSolarDate } from "../lib/calendar";

const readToday = () => toSolarDate(new Date());

export function useToday(): SolarDate {
  const [today, setToday] = useState(readToday);
  useEffect(() => {
    const refresh = () => {
      const next = readToday();
      setToday((current) => (toIsoDate(current) === toIsoDate(next) ? current : next));
    };
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 1000);
    const subscription = AppState.addEventListener("change", refresh);
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [today]);
  return today;
}

import * as Location from "expo-location";
import { t } from "../i18n";
import type { Place } from "./weather";

const MAX_AGE = 60 * 60 * 1000;
const TIMEOUT = 15_000;

const roundCoordinate = (value: number) => Math.round(value * 100) / 100;

async function currentPosition() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT);
  });
  try {
    return await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function locate({ canAsk }: { canAsk: boolean }): Promise<Place | null> {
  try {
    const current = await Location.getForegroundPermissionsAsync();
    const shouldAsk = !current.granted && (canAsk || current.status === Location.PermissionStatus.UNDETERMINED);
    const permission = shouldAsk ? await Location.requestForegroundPermissionsAsync() : current;
    if (!permission.granted) return null;
    const position = (await Location.getLastKnownPositionAsync({ maxAge: MAX_AGE })) ?? (await currentPosition());
    if (!position) return null;
    const latitude = roundCoordinate(position.coords.latitude);
    const longitude = roundCoordinate(position.coords.longitude);
    const [address] = await Location.reverseGeocodeAsync({ latitude, longitude }).catch(() => []);
    const city = address?.isoCountryCode === "VN" ? address.region : address?.city;
    return { name: city ?? address?.subregion ?? address?.region ?? t("place.here"), region: "", latitude, longitude, isAutomatic: true };
  } catch {
    return null;
  }
}

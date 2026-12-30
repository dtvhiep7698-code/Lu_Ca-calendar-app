export type Condition = "clear" | "partlyCloudy" | "cloudy" | "fog" | "rain" | "snow" | "storm";
export type Place = { name: string; region: string; latitude: number; longitude: number; isAutomatic?: boolean };
export type Weather = { temperature: number; high: number; low: number; condition: Condition; isDay: boolean; fetchedAt: number };

export const REFRESH_AFTER = 30 * 60 * 1000;
export const EXPIRES_AFTER = 3 * 60 * 60 * 1000;

const TIMEOUT = 10_000;

export const COMMON_PLACES: Place[] = [
  { name: "Hà Nội", region: "", latitude: 21.02, longitude: 105.84 },
  { name: "Hải Phòng", region: "", latitude: 20.86, longitude: 106.68 },
  { name: "Huế", region: "", latitude: 16.46, longitude: 107.59 },
  { name: "Đà Nẵng", region: "", latitude: 16.07, longitude: 108.21 },
  { name: "TP. Hồ Chí Minh", region: "", latitude: 10.82, longitude: 106.63 },
  { name: "Cần Thơ", region: "", latitude: 10.04, longitude: 105.79 },
];

export function conditionOf(code: number): Condition {
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 51) return "rain";
  if (code >= 45) return "fog";
  if (code === 3) return "cloudy";
  return code === 0 ? "clear" : "partlyCloudy";
}

export function weatherIcon({ condition, isDay }: Weather): string {
  if (condition === "clear") return isDay ? "☀️" : "🌙";
  return { partlyCloudy: "⛅", cloudy: "☁️", fog: "🌫️", rain: "🌧️", snow: "❄️", storm: "⛈️" }[condition];
}

export function parseWeather(data: any, fetchedAt: number): Weather {
  const values = [data?.current?.temperature_2m, data?.daily?.temperature_2m_max?.[0], data?.daily?.temperature_2m_min?.[0], data?.current?.weather_code];
  if (!values.every(Number.isFinite)) throw new Error("Unexpected weather response");
  const [temperature, high, low] = values.map((value) => Math.round(value) + 0);
  return { temperature, high, low, condition: conditionOf(values[3]), isDay: data.current.is_day !== 0, fetchedAt };
}

export function parsePlaces(data: any): Place[] {
  const results: any[] = Array.isArray(data?.results) ? data.results : [];
  return results
    .filter(({ name, latitude, longitude }) => typeof name === "string" && Number.isFinite(latitude) && Number.isFinite(longitude))
    .map(({ name, admin2, admin1, country, latitude, longitude }) => ({
      name,
      region: [...new Set([admin2, admin1, country])].filter((part) => part && part !== name).join(", "),
      latitude,
      longitude,
    }));
}

async function getJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Weather service answered ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchWeather({ latitude, longitude }: Place): Promise<Weather> {
  const query = `latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`;
  return parseWeather(await getJson(`https://api.open-meteo.com/v1/forecast?${query}`), Date.now());
}

export async function searchPlaces(name: string, language: string): Promise<Place[]> {
  return parsePlaces(await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=8&language=${language}`));
}

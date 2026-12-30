import assert from "node:assert/strict";
import { test } from "node:test";
import { conditionOf, parsePlaces, parseWeather } from "./weather.ts";

test("weather codes map to the right condition", () => {
  const expected = { 0: "clear", 1: "partlyCloudy", 2: "partlyCloudy", 3: "cloudy", 45: "fog", 48: "fog", 51: "rain", 65: "rain", 71: "snow", 77: "snow", 80: "rain", 82: "rain", 85: "snow", 86: "snow", 95: "storm", 99: "storm" };
  for (const [code, condition] of Object.entries(expected)) assert.equal(conditionOf(Number(code)), condition, code);
});

test("a weather response is rounded and a broken one is refused", () => {
  const data = { current: { temperature_2m: -0.4, weather_code: 1, is_day: 0 }, daily: { temperature_2m_max: [35.1], temperature_2m_min: [24.9] } };
  const weather = parseWeather(data, 5);
  assert.deepEqual(weather, { temperature: 0, high: 35, low: 25, condition: "partlyCloudy", isDay: false, fetchedAt: 5 });
  assert.throws(() => parseWeather({ ...data, daily: {} }, 5));
  assert.throws(() => parseWeather({ error: true }, 5));
});

test("places show where they are and a search without results is empty", () => {
  const hanoi = { name: "Hà Nội", admin1: "Hà Nội", country: "Việt Nam", latitude: 21, longitude: 105 };
  assert.deepEqual(parsePlaces({ results: [hanoi, { name: "Broken" }] }), [{ name: "Hà Nội", region: "Việt Nam", latitude: 21, longitude: 105 }]);
  assert.deepEqual(parsePlaces({}), []);
});

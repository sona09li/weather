import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import { after, before, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

process.env.NODE_ENV = "test";
process.env.WEATHER_DATA_DIR = await mkdtemp(path.join(os.tmpdir(), "weather-dashboard-"));

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(input);
  if (url.hostname === "geocoding-api.open-meteo.com") {
    if (url.searchParams.get("name") === "Unknown") return Response.json({ results: [] });
    if (url.searchParams.get("name") === "Html response") {
      return new Response("<html>upstream proxy error</html>", {
        headers: { "content-type": "text/html" },
      });
    }
    return Response.json({
      results: [{ name: "London", country: "United Kingdom", country_code: "GB", latitude: 51.5, longitude: -0.12 }],
    });
  }
  if (url.hostname === "api.open-meteo.com") {
    assert.equal(url.searchParams.get("latitude"), "51.5");
    assert.equal(url.searchParams.get("longitude"), "-0.12");
    assert.equal(url.searchParams.get("timezone"), "auto");
    return Response.json({
      timezone: "Europe/London",
      current: {
        temperature_2m: 18.4,
        relative_humidity_2m: 65,
        apparent_temperature: 17.7,
        is_day: 1,
        precipitation: 0.1,
        weather_code: 3,
        wind_speed_10m: 12.5,
        surface_pressure: 1012,
      },
      daily: {
        time: ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04", "2026-01-05"],
        weather_code: [3, 61, 0, 71, 95],
        temperature_2m_max: [20, 18, 19, 3, 16],
        temperature_2m_min: [12, 10, 11, -1, 13],
        sunrise: ["2026-01-01T08:00", "2026-01-02T08:00", "2026-01-03T08:00", "2026-01-04T08:00", "2026-01-05T08:00"],
        sunset: ["2026-01-01T16:00", "2026-01-02T16:00", "2026-01-03T16:00", "2026-01-04T16:00", "2026-01-05T16:00"],
      },
    });
  }
  if (url.hostname === "jsonplaceholder.typicode.com") {
    const body = JSON.parse(options.body);
    if (body.title === "HTML response") {
      return new Response("<html>service unavailable</html>", {
        headers: { "content-type": "text/html" },
      });
    }
    return Response.json({ ...body, id: options.method === "POST" ? 101 : 1 });
  }
  throw new Error(`Unexpected external request to ${url.hostname}`);
};

const { default: app } = await import("../server.js");
let server;
let baseUrl;
let temporaryDirectory;

before(async () => {
  temporaryDirectory = process.env.WEATHER_DATA_DIR;
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await once(server, "close");
  globalThis.fetch = originalFetch;
  await rm(temporaryDirectory, { recursive: true, force: true });
});

async function request(method, route, body) {
  const response = await new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request(`${baseUrl}${route}`, {
      method,
      headers: payload ? { "content-type": "application/json", "content-length": Buffer.byteLength(payload) } : {},
    }, (res) => {
      let data = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    req.on("error", reject);
    req.end(payload);
  });
  return response;
}

test("weather GET returns current conditions and a five-day Open-Meteo forecast", async () => {
  const result = await request("GET", "/api/weather?city=London&unit=metric");
  assert.equal(result.status, 200);
  assert.equal(result.body.current.temperature, 18);
  assert.equal(result.body.current.country, "GB");
  assert.equal(result.body.current.condition, "Overcast");
  assert.equal(result.body.current.sunrise, "2026-01-01T08:00");
  assert.equal(result.body.forecast.length, 5);
  assert.equal(result.body.forecast[1].condition, "Slight rain");
});

test("weather GET converts imperial preferences into Open-Meteo units", async () => {
  const result = await request("GET", "/api/weather?city=London&unit=imperial");
  assert.equal(result.status, 200);
  assert.equal(result.body.unit, "imperial");
});

test("weather GET reports unknown cities and invalid input", async () => {
  const unknown = await request("GET", "/api/weather?city=Unknown");
  assert.equal(unknown.status, 404);
  const missing = await request("GET", "/api/weather");
  assert.equal(missing.status, 400);
  const invalidUnit = await request("GET", "/api/weather?city=London&unit=kelvin");
  assert.equal(invalidUnit.status, 400);
});

test("weather GET returns a useful JSON error when Open-Meteo sends HTML", async () => {
  const result = await request("GET", "/api/weather?city=Html%20response");
  assert.equal(result.status, 502);
  assert.match(result.body.error, /weather service is temporarily unavailable/);
});

test("JSONPlaceholder demo POST and PUT forward valid payloads", async () => {
  const payload = { title: "Sunny day", body: "A test post" };
  const created = await request("POST", "/api/demo/posts", payload);
  assert.equal(created.status, 201);
  assert.equal(created.body.post.id, 101);
  assert.equal(created.body.post.title, payload.title);
  const updated = await request("PUT", "/api/demo/posts/1", payload);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.post.id, 1);
});

test("JSONPlaceholder errors are reported as JSON when the service sends HTML", async () => {
  const result = await request("POST", "/api/demo/posts", { title: "HTML response", body: "Test" });
  assert.equal(result.status, 502);
  assert.match(result.body.error, /public API is temporarily unavailable/);
});

test("JSONPlaceholder demo rejects an incomplete post", async () => {
  const result = await request("POST", "/api/demo/posts", { title: "Missing message" });
  assert.equal(result.status, 400);
});

test("health GET confirms the server is available", async () => {
  const result = await request("GET", "/api/health");
  assert.deepEqual(result, { status: 200, body: { status: "ok" } });
});

test("favorites POST, GET, and DELETE persist cities", async () => {
  const created = await request("POST", "/api/favorites", { city: "London", country: "GB" });
  assert.equal(created.status, 201);
  const listed = await request("GET", "/api/favorites");
  assert.equal(listed.body.favorites.length, 1);
  const removed = await request("DELETE", `/api/favorites/${created.body.favorite.id}`);
  assert.equal(removed.status, 200);
  assert.deepEqual(removed.body.favorites, []);
});

test("preferences PUT validates and saves the temperature unit and default city", async () => {
  const updated = await request("PUT", "/api/preferences", { unit: "imperial", defaultCity: "London" });
  assert.equal(updated.status, 200);
  assert.deepEqual(updated.body.preferences, { unit: "imperial", defaultCity: "London" });
  const saved = await request("GET", "/api/preferences");
  assert.deepEqual(saved.body.preferences, { unit: "imperial", defaultCity: "London" });
  const invalid = await request("PUT", "/api/preferences", { unit: "kelvin", defaultCity: "London" });
  assert.equal(invalid.status, 400);
});

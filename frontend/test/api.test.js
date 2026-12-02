import assert from "node:assert/strict";
import { test } from "node:test";
import { apiRequest } from "../src/api.js";

async function withFetch(fetchImplementation, callback) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = fetchImplementation;
  try {
    await callback();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("apiRequest reports HTML pages as a Vite/API configuration issue", async () => {
  await withFetch(async () => new Response("<html>The page cannot be found</html>", {
    status: 200,
    headers: { "content-type": "text/html" },
  }), async () => {
    await assert.rejects(
      apiRequest("/api/weather?city=Bengaluru"),
      /web page instead of weather data/,
    );
  });
});

test("apiRequest explains when the Vite proxy cannot reach Express", async () => {
  await withFetch(async () => new Response("http proxy error", {
    status: 500,
    headers: { "content-type": "text/plain" },
  }), async () => {
    await assert.rejects(
      apiRequest("/api/weather?city=Bengaluru"),
      /Express backend is running at http:\/\/localhost:5001/,
    );
  });
});

test("apiRequest reports malformed JSON without exposing a parser exception", async () => {
  await withFetch(async () => new Response("{invalid json", {
    status: 200,
    headers: { "content-type": "application/json" },
  }), async () => {
    await assert.rejects(
      apiRequest("/api/weather?city=Mandya"),
      /server returned invalid JSON/,
    );
  });
});

test("apiRequest uses JSON error messages for failed responses", async () => {
  await withFetch(async () => Response.json({ error: "City not found." }, { status: 404 }), async () => {
    await assert.rejects(apiRequest("/api/weather?city=Unknown"), /City not found/);
  });
});

test("apiRequest gives a clear message when the backend cannot be reached", async () => {
  await withFetch(async () => { throw new TypeError("fetch failed"); }, async () => {
    await assert.rejects(apiRequest("/api/weather?city=Bengaluru"), /backend is running on port 5001/);
  });
});

import { Router } from "express";
import { readStore, writeStore } from "../store.js";

const router = Router();
const DEFAULT_PREFERENCES = { unit: "metric", defaultCity: "" };

router.get("/", async (_request, response, next) => {
  try {
    response.json({ preferences: await readStore("preferences", DEFAULT_PREFERENCES) });
  } catch (error) {
    next(error);
  }
});

router.put("/", async (request, response, next) => {
  const { unit, defaultCity } = request.body;

  if (!["metric", "imperial"].includes(unit)) {
    return response.status(400).json({ error: "Temperature unit must be metric or imperial." });
  }
  if (typeof defaultCity !== "string") {
    return response.status(400).json({ error: "Default city must be text." });
  }

  try {
    const preferences = { unit, defaultCity: defaultCity.trim() };
    await writeStore("preferences", preferences);
    response.json({ preferences });
  } catch (error) {
    next(error);
  }
});

export default router;

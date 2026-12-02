import { randomUUID } from "node:crypto";
import { Router } from "express";
import { readStore, writeStore } from "../store.js";

const router = Router();

router.get("/", async (_request, response, next) => {
  try {
    const favorites = await readStore("favorites", []);
    response.json({ favorites });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  const city = typeof request.body.city === "string" ? request.body.city.trim() : "";
  const country = typeof request.body.country === "string" ? request.body.country.trim() : "";

  if (!city) {
    return response.status(400).json({ error: "A city name is required to save a favorite." });
  }

  try {
    const favorites = await readStore("favorites", []);
    const duplicate = favorites.find(
      (favorite) => favorite.city.toLowerCase() === city.toLowerCase()
        && favorite.country.toLowerCase() === country.toLowerCase(),
    );
    if (duplicate) {
      return response.status(200).json({ favorite: duplicate, message: "This city is already in your favorites." });
    }

    const favorite = { id: randomUUID(), city, country };
    favorites.push(favorite);
    await writeStore("favorites", favorites);
    response.status(201).json({ favorite });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (request, response, next) => {
  try {
    const favorites = await readStore("favorites", []);
    const remaining = favorites.filter((favorite) => favorite.id !== request.params.id);
    if (remaining.length === favorites.length) {
      return response.status(404).json({ error: "Favorite city not found." });
    }
    await writeStore("favorites", remaining);
    response.json({ favorites: remaining });
  } catch (error) {
    next(error);
  }
});

export default router;

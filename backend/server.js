import "dotenv/config";
import express from "express";
import cors from "cors";
import weatherRoutes from "./routes/weather.js";
import favoritesRoutes from "./routes/favorites.js";
import preferencesRoutes from "./routes/preferences.js";
import demoPostsRoutes from "./routes/demoPosts.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api/weather", weatherRoutes);
app.use("/api/favorites", favoritesRoutes);
app.use("/api/preferences", preferencesRoutes);
app.use("/api/demo/posts", demoPostsRoutes);

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "API endpoint not found." });
});

app.use((error, _request, response, _next) => {
  console.error("API error:", error);
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return response.status(400).json({ error: "Request body must contain valid JSON." });
  }
  const status = Number.isInteger(error.status) ? error.status : 500;
  response.status(status).json({
    error: status === 502 ? "A public API is temporarily unavailable. Please try again." : "An unexpected server error occurred.",
  });
});

const port = Number(process.env.PORT) || 5001;

if (process.env.NODE_ENV !== "test") {
  app.listen(port, () => {
    console.log(`Weather API listening at http://localhost:${port}`);
  });
}

export default app;

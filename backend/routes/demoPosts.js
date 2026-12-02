import { Router } from "express";
import { fetchJson } from "../fetchJson.js";

const router = Router();
const POSTS_URL = "https://jsonplaceholder.typicode.com/posts";

async function sendPost(method, url, body) {
  return fetchJson(url, {
    method,
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify(body),
  }, "JSONPlaceholder");
}

function validPostBody(body) {
  return typeof body?.title === "string"
    && body.title.trim().length > 0
    && typeof body?.body === "string"
    && body.body.trim().length > 0;
}

router.post("/", async (request, response, next) => {
  if (!validPostBody(request.body)) {
    return response.status(400).json({ error: "Add both a title and a message to create a demo post." });
  }

  try {
    const post = await sendPost("POST", POSTS_URL, {
      title: request.body.title.trim(),
      body: request.body.body.trim(),
      userId: 1,
    });
    response.status(201).json({ post, message: "JSONPlaceholder accepted the demo post." });
  } catch (error) {
    next(error);
  }
});

router.put("/1", async (request, response, next) => {
  if (!validPostBody(request.body)) {
    return response.status(400).json({ error: "Add both a title and a message to update the demo post." });
  }

  try {
    const post = await sendPost("PUT", `${POSTS_URL}/1`, {
      id: 1,
      title: request.body.title.trim(),
      body: request.body.body.trim(),
      userId: 1,
    });
    response.json({ post, message: "JSONPlaceholder accepted the demo update." });
  } catch (error) {
    next(error);
  }
});

export default router;

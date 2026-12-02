import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = process.env.WEATHER_DATA_DIR || path.join(backendDirectory, "data");

// Keep this single-user demo persistent with simple JSON files instead of a database.
export async function readStore(name, fallback) {
  try {
    const contents = await readFile(path.join(dataDirectory, `${name}.json`), "utf8");
    return JSON.parse(contents);
  } catch (error) {
    if (error.code === "ENOENT") {
      return fallback;
    }
    throw error;
  }
}

export async function writeStore(name, value) {
  await mkdir(dataDirectory, { recursive: true });
  await writeFile(path.join(dataDirectory, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

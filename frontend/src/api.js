function isJson(contentType) {
  return contentType.includes("application/json") || contentType.includes("+json");
}

export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new Error("Could not reach the Weather Dashboard server. Check that the backend is running on port 5001.");
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() || "";
  const responseText = await response.text();

  if (!response.ok) {
    if (isJson(contentType)) {
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        data = null;
      }
      if (typeof data?.error === "string") throw new Error(data.error);
    }

    if (response.status === 500 && !isJson(contentType)) {
      throw new Error(
        "The API proxy returned HTTP 500 instead of JSON. Check that the Express backend is running at http://localhost:5001 and that Vite's /api proxy is configured correctly.",
      );
    }

    throw new Error(
      `The server returned an error (HTTP ${response.status})${isJson(contentType) ? "." : " instead of JSON. Check the Weather Dashboard URL and Vite proxy."}`,
    );
  }

  if (!isJson(contentType)) {
    throw new Error(
      "The server returned a web page instead of weather data. Open the Weather Dashboard's Vite URL (not another app on localhost) and check its API proxy.",
    );
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error("The server returned invalid JSON. Check the backend API response and try again.");
  }
}

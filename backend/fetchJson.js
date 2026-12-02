function isJson(contentType) {
  return contentType.includes("application/json") || contentType.includes("+json");
}

export async function fetchJson(url, options, providerName) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    const error = new Error(`${providerName} is unavailable. Please try again.`);
    error.status = 502;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(`${providerName} returned HTTP ${response.status}.`);
    error.status = 502;
    throw error;
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() || "";
  if (!isJson(contentType)) {
    const error = new Error(`${providerName} returned a non-JSON response.`);
    error.status = 502;
    throw error;
  }

  try {
    return await response.json();
  } catch {
    const error = new Error(`${providerName} returned invalid JSON.`);
    error.status = 502;
    throw error;
  }
}

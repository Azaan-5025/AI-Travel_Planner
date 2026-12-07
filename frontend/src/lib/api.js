/**
 * Reusable frontend API client for the Wayfarer AI FastAPI backend.
 * Reads base URL from import.meta.env.VITE_API_BASE_URL.
 * Supports loopback fallback and Vite dev proxy for bulletproof local connectivity.
 */

const CONFIGURED_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) ||
  (typeof process !== "undefined" && process.env?.VITE_API_BASE_URL) ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Returns ordered candidate URLs for robust loopback and production connectivity.
 */
function getCandidateUrls(endpoint) {
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  if (!CONFIGURED_URL) {
    return [path];
  }

  const candidates = [`${CONFIGURED_URL}${path}`];

  // In local development, add reciprocal loopback and relative proxy fallback
  const isLocal = CONFIGURED_URL.includes("127.0.0.1") || CONFIGURED_URL.includes("localhost");
  if (isLocal) {
    if (CONFIGURED_URL.includes("127.0.0.1:8000")) {
      candidates.push(`http://localhost:8000${path}`);
    } else if (CONFIGURED_URL.includes("localhost:8000")) {
      candidates.push(`http://127.0.0.1:8000${path}`);
    }
    if (typeof window !== "undefined") {
      candidates.push(path);
    }
  }

  return [...new Set(candidates)];
}

/**
 * Helper to handle fetch errors and parse backend JSON responses.
 * Automatically tries candidate URLs on network connection failure.
 */
async function request(endpoint, options = {}) {
  const candidateUrls = getCandidateUrls(endpoint);
  const headers = {
    Accept: "application/json",
    ...options.headers,
  };

  // Only set Content-Type if a body is present (prevents unnecessary CORS preflight on GET)
  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  const config = {
    ...options,
    headers,
  };

  let lastError = null;
  let response = null;

  for (const url of candidateUrls) {
    try {
      response = await fetch(url, config);
      break; // Successfully reached server
    } catch (err) {
      lastError = err;
      if (err.name === "AbortError") {
        throw new ApiError("Request timed out. The AI agent took too long to respond.", {
          status: 408,
          code: "timeout",
        });
      }
      // Continue to next candidate URL on network error
    }
  }

  if (!response) {
    throw new ApiError(
      `Unable to connect to the backend at ${CONFIGURED_URL}. Ensure the FastAPI server is running.`,
      { status: 0, code: "network_error", details: lastError?.message }
    );
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errorInfo = data?.error || {};
    const code = errorInfo.code || `http_${response.status}`;
    let message = errorInfo.message || response.statusText || "Request failed";

    // Format validation errors nicely if details array is provided
    if (response.status === 422 && Array.isArray(errorInfo.details)) {
      const fieldErrors = errorInfo.details
        .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
        .join("; ");
      if (fieldErrors) {
        message = `Validation error: ${fieldErrors}`;
      }
    }

    throw new ApiError(message, {
      status: response.status,
      code,
      details: errorInfo.details,
    });
  }

  return data;
}

/**
 * GET /api/health — checks backend availability and planning mode.
 */
export async function getHealth(signal) {
  return request("/api/health", { method: "GET", signal });
}

/**
 * POST /api/itinerary — triggers LangChain agent / fallback planner.
 */
export async function createItinerary(trip, signal) {
  const payload = {
    source_city: (trip.source_city || trip.source || "").trim(),
    destination: (trip.destination || "").trim(),
    start_date: trip.start_date || trip.startDate,
    end_date: trip.end_date || trip.endDate,
    travellers: Number(trip.travellers) || 1,
    budget_inr: Number(trip.budget_inr || trip.budget) || 10000,
    preferences: Array.isArray(trip.preferences) ? trip.preferences : [],
    pace: trip.pace || "balanced",
    travel_style: trip.travel_style || trip.style || "comfort",
  };

  return request("/api/itinerary", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

/**
 * GET /api/weather — retrieves live Open-Meteo forecast or seasonal climate fallback.
 * @param {string} destination - City name
 * @param {string} [startDate] - Optional YYYY-MM-DD
 * @param {string} [endDate] - Optional YYYY-MM-DD
 * @param {AbortSignal} [signal] - Optional abort signal
 */
export async function getWeather(destination, startDate, endDate, signal) {
  const params = new URLSearchParams({ destination });
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  return request(`/api/weather?${params.toString()}`, {
    method: "GET",
    signal,
  });
}
